"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { FormLivro } from "../../../FormLivro";

export function Editar(props: Omit<ComponentProps<typeof FormLivro>, "aoVoltar" | "titulo"> & { livroId: string }) {
  const router = useRouter();
  return <FormLivro {...props} titulo="Editar livro" aoVoltar={() => router.push(`/livro/${props.livroId}`)} />;
}
