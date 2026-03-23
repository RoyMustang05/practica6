import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BotonEliminarReserva } from "./boton-eliminar";
import { BotonConfirmarReserva } from "./boton-confirmar";
import { tarjeta } from "@/app/lib/estilos";

const etiquetaEstado: Record<string, string> = {
  pendiente: "bg-yellow-50 text-yellow-700 border-yellow-200",
  confirmada: "bg-green-50 text-green-700 border-green-200",
  cancelada: "bg-gray-100 text-gray-500 border-gray-200",
};

type Props = {
  searchParams?: Promise<{ estado?: string }>;
};

export default async function PaginaReservas(props: Props) {
  const searchParams = await props.searchParams;
  const estadoFiltro = searchParams?.estado;

  const where = estadoFiltro ? { estado: estadoFiltro } : {};

  const reservas = await prisma.reserva.findMany({
    where,
    orderBy: { fecha: "asc" },
    include: { servicio: true },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Reservas</h1>
        <Link
          href="/reservas/nueva"
          className="bg-black text-white px-4 py-2 rounded text-sm hover:bg-gray-800 transition-colors"
        >
          Nueva reserva
        </Link>
      </div>

      <div className="mb-6 flex gap-2 text-sm overflow-x-auto pb-2">
        <Link href="/reservas" className={`px-3 py-1 rounded border whitespace-nowrap ${!estadoFiltro ? 'bg-gray-200 font-medium' : 'bg-white hover:bg-gray-50 text-gray-600'}`}>Todas</Link>
        <Link href="/reservas?estado=pendiente" className={`px-3 py-1 rounded border whitespace-nowrap ${estadoFiltro === 'pendiente' ? 'bg-yellow-100 border-yellow-300 font-medium text-yellow-800' : 'bg-white hover:bg-gray-50 text-gray-600'}`}>Pendientes</Link>
        <Link href="/reservas?estado=confirmada" className={`px-3 py-1 rounded border whitespace-nowrap ${estadoFiltro === 'confirmada' ? 'bg-green-100 border-green-300 font-medium text-green-800' : 'bg-white hover:bg-gray-50 text-gray-600'}`}>Confirmadas</Link>
        <Link href="/reservas?estado=cancelada" className={`px-3 py-1 rounded border whitespace-nowrap ${estadoFiltro === 'cancelada' ? 'bg-gray-200 border-gray-400 font-medium text-gray-700' : 'bg-white hover:bg-gray-50 text-gray-600'}`}>Canceladas</Link>
      </div>

      {reservas.length === 0 ? (
        <p className="text-sm text-gray-400">No hay reservas registradas para este filtro.</p>
      ) : (
        <ul className="space-y-3">
          {reservas.map((reserva) => (
            <li
              key={reserva.id}
              className={`${tarjeta} flex items-start justify-between`}
            >
              <div>
                <p className="font-medium text-sm">{reserva.nombre}</p>
                <p className="text-xs text-gray-400 mt-0.5">{reserva.correo}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {reserva.servicio.nombre} -{" "}
                  {new Date(reserva.fecha).toLocaleString("es-SV")}
                </p>
                <span
                  className={`inline-block mt-2 text-xs px-2 py-0.5 rounded border ${
                    etiquetaEstado[reserva.estado] ?? etiquetaEstado.pendiente
                  }`}
                >
                  {reserva.estado}
                </span>
              </div>
              <div className="flex flex-col gap-2 shrink-0 ml-4">
                {reserva.estado === "pendiente" && <BotonConfirmarReserva id={reserva.id} />}
                {reserva.estado !== "cancelada" && <BotonEliminarReserva id={reserva.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
