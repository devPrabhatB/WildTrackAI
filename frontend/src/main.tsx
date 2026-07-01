import React from "react"
import ReactDOM from "react-dom/client"
import { RouterProvider } from "react-router-dom"
import { Provider } from "react-redux"
import { store } from "@/store/store"
import { rehydrateFromStorage } from "@/store/slices/authSlice"
import { ToastContainer } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import "@/index.css"
import { router } from "@/routes"

store.dispatch(rehydrateFromStorage())

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
      <ToastContainer position="top-right" autoClose={3000} newestOnTop />
    </Provider>
  </React.StrictMode>
)
