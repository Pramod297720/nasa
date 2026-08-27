// import React from "react";
// import { useNavigate } from "@tanstack/react-location";
// import ErrorFallback from "./ErrorFallback";

// class ErrorBoundary extends React.Component {
//   constructor(props) {
//     super(props);
//     this.state = { hasError: false }; // this is the initial state
//   }

//   static getDerivedStateFromError(error) {
//     //Update state so the next render will show the fallback UI.
//     return { hasError: true };
//   }
//   componentDidCatch(error, errorInfo) {
//     // You can also log the error to an error reporting service
//     console.error("Error caught in error boundary", error, errorInfo);
//   }
//   handleRetry = () => {
//     // reset the state and optionally reload the page
//     this.setState({ hasError: false });
//   };
//   render() {
//     console.log("this.state.hasError: ", this.state.hasError);
//     if (this.state.hasError) {
//       return <ErrorFallback onRetry={this.handleRetry} />;
//     }

//     return this.props.children;
//   }
// }

// const ErrorBoundaryWithRetry = ({ children }) => {
//   const navigate = useNavigate();

//   return <ErrorBoundary navigate={navigate}>{children}</ErrorBoundary>;
// };

// export default ErrorBoundaryWithRetry;
// src/app/components/ErrorBoundary.jsx

import React from "react";
import ErrorFallback from "./ErrorFallback";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error caught in error boundary", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={this.handleRetry} />;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
