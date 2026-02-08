package commands

import (
	"github.com/spf13/cobra"
	"crossview-go-server/api/middlewares"
	"crossview-go-server/api/routes"
	"crossview-go-server/lib"
)

// ServeCommand test command
type ServeCommand struct{}

func (s *ServeCommand) Short() string {
	return "serve application"
}

func (s *ServeCommand) Setup(cmd *cobra.Command) {}

func (s *ServeCommand) Run() lib.CommandRunner {
	return func(
		middleware middlewares.Middlewares,
		env lib.Env,
		router lib.RequestHandler,
		route routes.Routes,
		logger lib.Logger,
	) {
		logger.Info("Starting crossplane-explorer-web in desktop mode...")
		logger.Info("No authentication required - running in single-user mode")
		logger.Info("Kubeconfig will be auto-detected from ~/.kube/config")
		
		middleware.Setup()
		route.Setup()

		logger.Info("Running server on port " + env.ServerPort)
		if env.ServerPort == "" {
			_ = router.Gin.Run()
		} else {
			_ = router.Gin.Run(":" + env.ServerPort)
		}
	}
}

func NewServeCommand() *ServeCommand {
	return &ServeCommand{}
}
