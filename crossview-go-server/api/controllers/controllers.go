package controllers


import (
	"crossview-go-server/api/controllers/config"
	"crossview-go-server/api/controllers/kubernetes"
	"go.uber.org/fx"
)

var Module = fx.Options(
	fx.Provide(kubernetes.NewKubernetesController),
	fx.Provide(kubernetes.NewWatchController),
	fx.Provide(config.NewConfigController),
)
