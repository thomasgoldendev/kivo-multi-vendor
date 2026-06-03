export const hashPassword = (): Promise<string> => Promise.resolve('mock-hash');
export const verifyPassword = (): Promise<boolean> => Promise.resolve(true);
export const constantTimeEqual = (): boolean => true;
