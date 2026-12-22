/* Cargador de marca — eslabones en X de GESTEK en movimiento cinético. */
import GestekEstadoAnimado from './GestekEstadoAnimado.jsx';

export default function GLoader({ size = 'md', message, fullscreen = false, estado = 'cargando' }) {
  const px = size === 'xl' ? 88 : size === 'lg' ? 68 : size === 'sm' ? 34 : 52;

  const inner = (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center" style={{ width: px, height: px }}>
        <div
          className="absolute inset-0 rounded-full blur-2xl pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(224,177,43,.45), transparent 70%)',
            animation: 'gkHalo 2.4s ease-in-out infinite',
          }}
        />
        <GestekEstadoAnimado estado={estado} size={px} className="relative" label={message || 'Cargando'} />
      </div>
      {message && (
        <p className="text-sm text-text-2 font-medium animate-[pulseSoft_2s_ease-in-out_infinite]">
          {message}
        </p>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/90 backdrop-blur-sm">
        {inner}
      </div>
    );
  }

  return <div className="flex items-center justify-center py-12">{inner}</div>;
}
