"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// Esquema de validación para el formulario de reserva.
// servicioId llega como string desde el select y se convierte a número con z.coerce.
const EsquemaReserva = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio."),
  correo: z.string().email("El correo no es válido."),
  fecha: z.string().min(1, "La fecha es obligatoria."),
  servicioId: z.coerce.number({ message: "Debe seleccionar un servicio." }),
});

// Crea una nueva reserva asociada a un servicio existente.
// La fecha se convierte a objeto Date antes de guardarse en la base de datos.
export async function crearReserva(_estadoPrevio: any, formData: FormData) {
  const campos = EsquemaReserva.safeParse({
    nombre: formData.get("nombre"),
    correo: formData.get("correo"),
    fecha: formData.get("fecha"),
    servicioId: formData.get("servicioId"),
  });

  // Si la validación falla, se retorna el objeto de errores al componente.
  if (!campos.success) {
    return {
      errores: campos.error.flatten().fieldErrors,
      mensaje: "Error de validación.",
    };
  }

  // Validación de disponibilidad: evitar superposición de horarios
  const servicio = await prisma.servicio.findUnique({
    where: { id: campos.data.servicioId },
  });

  if (servicio) {
    const duracionMs = servicio.duracion * 60 * 1000;
    const newStart = new Date(campos.data.fecha).getTime();
    const newEnd = newStart + duracionMs;

    const reservaConflictiva = await prisma.reserva.findFirst({
      where: {
        servicioId: campos.data.servicioId,
        estado: { not: "cancelada" },
        fecha: {
          lt: new Date(newEnd),
          gt: new Date(newStart - duracionMs),
        },
      },
    });

    if (reservaConflictiva) {
      return {
        errores: { fecha: ["El horario seleccionado se cruza con otra reserva."] },
        mensaje: "Error de disponibilidad.",
      };
    }
  }

  await prisma.reserva.create({
    data: {
      nombre: campos.data.nombre,
      correo: campos.data.correo,
      fecha: new Date(campos.data.fecha),
      servicioId: campos.data.servicioId,
    },
  });

  revalidatePath("/reservas");
  redirect("/reservas");
}

// Cancela una reserva por ID cambiando su estado.
// Retorna un objeto de resultado para que el componente pueda mostrar un error si falla.
export async function cancelarReserva(id: number) {
  try {
    await prisma.reserva.update({
      where: { id },
      data: { estado: "cancelada" },
    });
    revalidatePath("/reservas");
    return { exito: true };
  } catch {
    return { exito: false, mensaje: "No se pudo cancelar la reserva." };
  }
}

// Confirma una reserva por ID cambiando su estado.
// Retorna un objeto de resultado para que el componente pueda mostrar un error si falla.
export async function confirmarReserva(id: number) {
  try {
    await prisma.reserva.update({
      where: { id },
      data: { estado: "confirmada" },
    });
    revalidatePath("/reservas");
    return { exito: true };
  } catch {
    return { exito: false, mensaje: "No se pudo confirmar la reserva." };
  }
}
