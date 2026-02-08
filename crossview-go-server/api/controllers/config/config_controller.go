package config

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"crossview-go-server/lib"
)

type ConfigController struct {
	logger lib.Logger
	env    lib.Env
}

func NewConfigController(logger lib.Logger, env lib.Env) ConfigController {
	return ConfigController{
		logger: logger,
		env:    env,
	}
}

func (c *ConfigController) GetDatabaseConfig(ctx *gin.Context) {
	// Desktop mode - no database required
	ctx.JSON(http.StatusOK, gin.H{
		"mode": "desktop",
		"message": "Running in desktop mode - no database required",
	})
}