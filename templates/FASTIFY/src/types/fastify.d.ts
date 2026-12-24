// Aumento de tipos de Fastify para exponer el usuario autenticado.
import "fastify"

declare module "fastify" {
  interface FastifyRequest {
    userId: string
    userEmail: string
    userRole: string
  }
}