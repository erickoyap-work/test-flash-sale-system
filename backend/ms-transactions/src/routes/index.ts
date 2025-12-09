import createTransactionRoutes from "./transactions";
import createHealthCheckRoutes from "./health-check";

const routes = [
    createTransactionRoutes,
    createHealthCheckRoutes
];

const createRoutes = (context) => {
    routes.forEach((route) => route(context));
}

export default createRoutes;