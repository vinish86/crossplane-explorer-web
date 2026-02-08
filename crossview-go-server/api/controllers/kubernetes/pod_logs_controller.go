package kubernetes

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

// GetPodLogs retrieves logs from a pod
func (c *KubernetesController) GetPodLogs(ctx *gin.Context) {
	resourceName := ctx.Query("resourceName")
	resourceKind := ctx.Query("kind") // "Function" or "Provider"
	contextName := ctx.Query("context")
	tailLines := ctx.Query("tailLines")
	
	if resourceName == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "resourceName parameter is required"})
		return
	}
	
	if resourceKind == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "kind parameter is required (Function or Provider)"})
		return
	}
	
	if contextName == "" {
		contextName = c.kubernetesService.GetCurrentContext()
	}
	
	// Determine the label selector based on resource kind
	var labelSelector string
	switch resourceKind {
	case "Function":
		labelSelector = fmt.Sprintf("pkg.crossplane.io/function=%s", resourceName)
	case "Provider":
		labelSelector = fmt.Sprintf("pkg.crossplane.io/provider=%s", resourceName)
	default:
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "kind must be 'Function' or 'Provider'"})
		return
	}
	
	// Parse tail lines (default to 100)
	tail := int64(100)
	if tailLines != "" {
		if parsedTail, err := strconv.ParseInt(tailLines, 10, 64); err == nil {
			tail = parsedTail
		}
	}
	
	// Get the clientset
	clientset, err := c.kubernetesService.GetClientset()
	if err != nil {
		c.logger.Errorf("Failed to get Kubernetes clientset: %s", err.Error())
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	
	// List pods with the label selector in crossplane-system namespace
	namespace := "crossplane-system"
	listOptions := metav1.ListOptions{
		LabelSelector: labelSelector,
	}
	
	ctxWithTimeout, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	
	pods, err := clientset.CoreV1().Pods(namespace).List(ctxWithTimeout, listOptions)
	if err != nil {
		c.logger.Errorf("Failed to list pods: %s", err.Error())
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to list pods: %s", err.Error())})
		return
	}
	
	if len(pods.Items) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{
			"error": fmt.Sprintf("No pods found for %s '%s'", resourceKind, resourceName),
			"logs": "",
		})
		return
	}
	
	// Get logs from the first pod (most recent)
	pod := pods.Items[0]
	podName := pod.Name
	
	// Get the main container name (usually the first container)
	containerName := ""
	if len(pod.Spec.Containers) > 0 {
		containerName = pod.Spec.Containers[0].Name
	}
	
	logOptions := &corev1.PodLogOptions{
		Container:  containerName,
		TailLines:  &tail,
		Timestamps: true,
	}
	
	// Get the logs
	req := clientset.CoreV1().Pods(namespace).GetLogs(podName, logOptions)
	podLogs, err := req.Stream(ctxWithTimeout)
	if err != nil {
		c.logger.Errorf("Failed to get pod logs: %s", err.Error())
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": fmt.Sprintf("Failed to get logs: %s", err.Error()),
			"podName": podName,
		})
		return
	}
	defer podLogs.Close()
	
	// Read all logs
	logs := ""
	scanner := bufio.NewScanner(podLogs)
	for scanner.Scan() {
		logs += scanner.Text() + "\n"
	}
	
	if err := scanner.Err(); err != nil && err != io.EOF {
		c.logger.Errorf("Error reading logs: %s", err.Error())
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Error reading logs: %s", err.Error())})
		return
	}
	
	ctx.JSON(http.StatusOK, gin.H{
		"logs": logs,
		"podName": podName,
		"containerName": containerName,
		"namespace": namespace,
	})
}
