package routes

import (
	"crossview-go-server/api/controllers/kubernetes"
	"crossview-go-server/lib"
)

type KubernetesRoutes struct{
	logger lib.Logger
	handler lib.RequestHandler
	controller kubernetes.KubernetesController
	watchController *kubernetes.WatchController
}

func NewKubernetesRoutes(
	logger lib.Logger,
	handler lib.RequestHandler,
	controller kubernetes.KubernetesController,
	watchController *kubernetes.WatchController,
) KubernetesRoutes{
	return KubernetesRoutes{
		logger: logger,
		handler: handler,
		controller: controller,
		watchController: watchController,
	}
}

func (r KubernetesRoutes) Setup(){
	r.logger.Info("Setting up Kubernetes routes (no authentication required)")
	api := r.handler.Gin.Group("/api")
	{
		api.GET("/kubernetes/status", r.controller.GetStatus)
		api.POST("/kubernetes/context", r.controller.SetContext)
		api.PUT("/kubernetes/context", r.controller.SetContext)
		api.GET("/kubernetes/context", r.controller.GetCurrentContext)
		api.GET("/kubernetes/contexts", r.controller.GetContexts)
		api.GET("/kubernetes/connection", r.controller.CheckConnection)
		api.POST("/kubernetes/kubeconfig", r.controller.AddKubeConfig)
		
		api.GET("/contexts", r.controller.GetContexts)
		api.GET("/contexts/current", r.controller.GetCurrentContext)
		api.POST("/contexts/current", r.controller.SetContext)
		api.POST("/contexts/add", r.controller.AddKubeConfig)
		api.DELETE("/contexts", r.controller.RemoveContext)
		
		api.GET("/resources", r.controller.GetResources)
		api.GET("/resource", r.controller.GetResource)
		api.GET("/events", r.controller.GetEvents)
		api.GET("/managed", r.controller.GetManagedResources)
		api.GET("/watch", r.watchController.WatchResources)
		api.GET("/pods/logs", r.controller.GetPodLogs)
	}
}