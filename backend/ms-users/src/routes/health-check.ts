const createHealthCheckRoutes = (context) => {
    const { app } = context;

    app.get('/health', (req, res) => {
        res.status(200).json({ status: 'OK' });
    });
};

export default createHealthCheckRoutes;

