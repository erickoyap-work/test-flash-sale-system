import createUserRoutes from "./users";
import createHealthCheckRoutes from "./health-check";

const routes = [
    createUserRoutes,
    createHealthCheckRoutes
];

const createRoutes = (context) => {
    routes.forEach((route) => route(context));
}

export default createRoutes;