import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./styles.css";
import Layout from "./components/Layout";
import AssetsPage from "./pages/AssetsPage";
import AssetDetailPage from "./pages/AssetDetailPage";
import LogsPage from "./pages/LogsPage";
import OutputsPage from "./pages/OutputsPage";
import UploadPage from "./pages/UploadPage";
import ConfigPage from "./pages/ConfigPage";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <AssetsPage /> },
      { path: "/assets/:id", element: <AssetDetailPage /> },
      { path: "/logs", element: <LogsPage /> },
      { path: "/outputs", element: <OutputsPage /> },
      { path: "/upload", element: <UploadPage /> },
      { path: "/config", element: <ConfigPage /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
