package routes

import "go.uber.org/fx"

var Module = fx.Options(
	fx.Provide(NewHealthRoutes),
	fx.Provide(NewKubernetesRoutes),
	fx.Provide(NewConfigRoutes),
	fx.Provide(NewFrontendRoutes),
	fx.Provide(NewRoutes),
)

type Routes []Route

type Route interface {
	Setup()
}

func NewRoutes(
	healthRoutes HealthRoutes,
	kubernetesRoutes KubernetesRoutes,
	configRoutes ConfigRoutes,
	frontendRoutes FrontendRoutes,
) Routes {
	return Routes{
		healthRoutes,
		kubernetesRoutes,
		configRoutes,
		frontendRoutes,
	}
}

func (r Routes) Setup() {
	for _, route := range r {
		route.Setup()
	}
}
