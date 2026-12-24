// Aumento de tipos de Express para exponer el usuario autenticado.
declare global {
  namespace Express {
    interface Request {
      userId: string
      userEmail: string
      userRole: string
    }
  }
}

export {}