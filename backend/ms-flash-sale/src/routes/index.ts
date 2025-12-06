import createFlashSaleItemRoutes from "./flash-sale-item";
import createHealthCheckRoutes from "./health-check";

const routes = [
    createFlashSaleItemRoutes,
    createHealthCheckRoutes
];

const createRoutes = (context) => {
    routes.forEach((route) => route(context));
}

export default createRoutes;