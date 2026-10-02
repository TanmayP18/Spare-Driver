export const AuthService = {
  loginAsCustomer: async (): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, 300));
  },
  
  loginAsDriver: async (): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, 300));
  },
  
  loginAsAdmin: async (): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, 300));
  },
  
  logout: async (): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, 300));
  }
};
