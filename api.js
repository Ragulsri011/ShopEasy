(() => {
  const defaultBaseURL = location.protocol === "file:" ? "http://localhost:5000/api" : "/api";
  const baseURL = window.SHOP_API_BASE_URL || defaultBaseURL;

  async function request(method, path, options = {}) {
    const normalizedBase = baseURL.replace(/\/+$/, "");
    const normalizedPath = String(path).startsWith("/") ? String(path) : `/${path}`;
    const url = new URL(`${normalizedBase}${normalizedPath}`, location.href);
    Object.entries(options.params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    });

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    const headers = { Accept: "application/json" };
    const init = {
      method: String(method).toUpperCase(),
      credentials: "include",
      signal: controller.signal,
      headers,
    };
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, init);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.message || "The request could not be completed.");
        error.response = { data, status: response.status };
        throw error;
      }
      return { data, status: response.status };
    } catch (error) {
      if (error.name === "AbortError") error.code = "ECONNABORTED";
      throw error;
    } finally {
      window.clearTimeout(timer);
    }
  }

  window.shopApi = {
    get: (path, options) => request("GET", path, options),
    post: (path, body) => request("POST", path, { body }),
    put: (path, body) => request("PUT", path, { body }),
    delete: (path) => request("DELETE", path),
  };

  window.shopApiErrorMessage = (error) => {
    const data = error?.response?.data;
    if (Array.isArray(data?.errors) && data.errors.length) {
      return data.errors.map((item) => item.message).join(" ");
    }
    if (data?.message) return data.message;
    if (error?.code === "ECONNABORTED") return "The ShopEase server took too long to respond. Please try again.";
    return "Could not reach the ShopEase server. Check that the backend is running and try again.";
  };
})();
