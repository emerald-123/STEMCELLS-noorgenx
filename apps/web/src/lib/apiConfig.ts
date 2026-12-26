// apphosting.yaml sets NEXT_PUBLIC_API_URL; older local setups used NEXT_PUBLIC_API_BASE_URL.
// Reading only the latter left the deployed site pointing at localhost.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
