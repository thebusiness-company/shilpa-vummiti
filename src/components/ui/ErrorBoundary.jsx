import { Component } from "react";
import PropTypes from "prop-types";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Application render error:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 py-16 text-center bg-white">
          <h1 className="text-2xl md:text-3xl font-tenor text-[#183028] mb-3">
            Something went wrong
          </h1>
          <p className="text-sm md:text-base text-gray-600 max-w-md mb-6">
            We encountered an unexpected error while displaying this page. Please try reloading.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="bg-[#DB2961]/20 text-[#DB2961] hover:bg-[#183028] hover:text-white px-6 py-2.5 text-sm font-medium tracking-wide transition cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
};

export default ErrorBoundary;
