// import { StrictMode } from 'react'
// import { createRoot } from 'react-dom/client'
// import './index.css'
// import App from './App.tsx'

// createRoot(document.getElementById('root')!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// )
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ContentSync from "./components/ContentSync";
import { ConfigProvider } from "antd";
import { Provider } from "react-redux";
import { store } from "./store";
import { setupContentPersistence } from "./services/contentPersist";
import { BrowserRouter } from "react-router-dom";
import "antd/dist/reset.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/index.scss";

// Instant header on reload: seed categories/store config from the last visit
setupContentPersistence(store);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#8e2de2",
          borderRadius: 8,
          fontFamily: "'Poppins', sans-serif",
        },
      }}
    >
      <Provider store={store}>
        <BrowserRouter>
          {/* Keeps cached storefront content fresh in the background */}
          <ContentSync />
          <App />
        </BrowserRouter>
      </Provider>
    </ConfigProvider>
  </StrictMode>,
);
