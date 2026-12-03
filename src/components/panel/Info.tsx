/** Icono ⓘ con una explicación que aparece al pasar el ratón, al tocarlo o al llegar con el teclado. */
export function Info({ texto }: { texto: string }) {
  return (
    <span className="info" tabIndex={0} role="note" aria-label={texto} data-tip={texto}>
      <span aria-hidden="true">i</span>
    </span>
  );
}
