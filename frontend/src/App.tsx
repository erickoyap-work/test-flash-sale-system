import { RouterProvider, createBrowserRouter } from "react-router-dom";

import FlashSaleProduct from "./app/FlashSaleProduct";
import HomeLayout from "./app/HomeLayout";
import Login from "./app/Login";
import ProtectedRoute from "./components/ProtectedRoute";

const router = createBrowserRouter([
  {
    path: "/",
    element: <HomeLayout />,
    children: [
      {
        index: true,
        element: <Login />,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: "flash-sale",
            element: <FlashSaleProduct />,
          },
        ],
      },
      {
        path: "*",
        element: <Login />,
      },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
