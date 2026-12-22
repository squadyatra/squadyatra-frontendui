export const config = {
  demo:
    import.meta.env.VITE_DEMO_MODE === 'true' ||
    (import.meta.env.VITE_DEMO_MODE !== 'false' && import.meta.env.VITE_DATA_MODE !== 'live'),
  gatewayUrl: import.meta.env.DEV ? '' : import.meta.env.VITE_API_GATEWAY_URL ?? '',
}
