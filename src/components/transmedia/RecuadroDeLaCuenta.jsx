import { useId } from 'react';
import { useLoginEnLaTarjeta } from '@/hooks/useLoginEnLaTarjeta';
import { AVISO_DE_OTRA_FORMA } from '@/lib/otraForma';

// El recuadro de «La obra toma forma» cuando empezar esta forma pide la cuenta
// (D-10, nota del 15 dic 2026; maqueta «La segunda forma», versión 4, aprobada
// por Carlos para escritorio el mismo día). Todo a la vista, sin ventana encima:
// el recuadro dice el aviso, debajo va el correo, y el mismo botón de siempre
// dice «Iniciar sesión»; después pide el código en el mismo lugar. Mientras
// tanto, el bloque de la forma cede su lugar al tigre (data-pide-cuenta en
// Transmedia.jsx e index.css). Al entrar, vuelve la pregunta.
//
// Desde el 15 dic 2026, noche, en dos tiempos (Carlos: «que se despliegue el
// salvaguardas una vez que escoja iniciar sesión. De lo contrario, hay que
// dejarlo libre de leer todo»): primero el aviso y solo el botón «Iniciar
// sesión», con la ficha entera a la vista; el botón abre el correo y los
// enlaces aquí, y el tigre en el bloque de la forma (abierto / onAbrir).
//
// Mismas clases que el recuadro y el botón de VitranaQuestionReveal, para que
// nada brinque al pasar de uno a otro. Textos del código: de Claude, por revisar.
const BOTON =
  'w-full rounded-full border border-purple-500/70 text-purple-100 hover:bg-purple-500/20 tracking-[0.25em] text-xs uppercase px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';
const ENLACE = 'underline underline-offset-4 decoration-slate-400/70 transition-colors hover:text-white disabled:opacity-50';

const RecuadroDeLaCuenta = ({ formaEnCurso, onAntesDeSalir, abierto = true, onAbrir = null }) => {
  const login = useLoginEnLaTarjeta({ onAntesDeSalir });
  const uid = useId();
  const enCodigo = login.step === 'otp';

  return (
    <div className="flex flex-col gap-5" data-recuadro-de-la-cuenta>
      <div className="form-surface relative overflow-hidden px-6 py-8">
        <p className="mb-3 text-[0.62rem] uppercase tracking-[0.3em] text-slate-500/70 text-center select-none">
          {AVISO_DE_OTRA_FORMA.titulo}
        </p>
        <p className="text-slate-800 text-base leading-relaxed text-center font-light" aria-live="polite">
          {enCodigo
            ? `Te mandamos un código de 6 dígitos a ${login.submittedEmail}. Escríbelo aquí.`
            : AVISO_DE_OTRA_FORMA.frase(formaEnCurso)}
        </p>
      </div>

      {!abierto ? (
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">
          <button type="button" className={BOTON} onClick={() => onAbrir?.()}>
            Iniciar sesión
          </button>
        </div>
      ) : (
      <form
        onSubmit={enCodigo ? login.verifyOtp : login.sendOtp}
        className="mx-auto flex w-full max-w-md flex-col gap-3"
      >
        {enCodigo ? (
          <>
            <label htmlFor={`${uid}-codigo`} className="sr-only">Código de verificación</label>
            <input
              id={`${uid}-codigo`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              value={login.otpCode}
              onChange={(e) => login.setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="form-surface form-surface--pill w-full px-5 py-2.5 text-center text-lg tracking-[0.45em]"
              disabled={login.pendingVerify}
              autoFocus
            />
            <button type="submit" className={BOTON} disabled={login.otpCode.length < 6 || login.pendingVerify}>
              {login.pendingVerify ? 'Verificando…' : 'Confirmar código'}
            </button>
            <button type="button" onClick={login.resend} className={`${ENLACE} mx-auto text-sm text-slate-300/80`}>
              ¿No llegó? Reenviar código
            </button>
          </>
        ) : (
          <>
            <label htmlFor={`${uid}-correo`} className="sr-only">Correo electrónico</label>
            <input
              id={`${uid}-correo`}
              type="email"
              value={login.email}
              onChange={(e) => login.setEmail(e.target.value)}
              placeholder="nombre@correo.com"
              className="form-surface form-surface--pill w-full px-5 py-2.5 text-base"
              required
              disabled={login.isSubmitting}
              autoFocus={Boolean(onAbrir)}
            />
            <button type="submit" className={BOTON} disabled={login.isSubmitting}>
              {login.pendingSend ? 'Enviando código…' : 'Iniciar sesión'}
            </button>
            <p className="flex items-center justify-center gap-4 text-sm text-slate-200/75">
              <span>o entra con</span>
              <button type="button" onClick={login.conGoogle} disabled={login.isSubmitting} className={ENLACE}>
                {login.pendingProvider === 'google' ? 'Abriendo…' : 'Google'}
              </button>
              <button type="button" onClick={login.conApple} disabled={login.isSubmitting} className={ENLACE}>
                {login.pendingProvider === 'apple' ? 'Abriendo…' : 'Apple'}
              </button>
            </p>
          </>
        )}
        {login.feedback ? (
          <p
            className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
              login.feedback.type === 'error'
                ? 'border-rose-300/20 bg-rose-500/10 text-rose-100'
                : 'border-emerald-300/20 bg-emerald-500/10 text-emerald-100'
            }`}
          >
            {login.feedback.text}
          </p>
        ) : null}
      </form>
      )}
    </div>
  );
};

export default RecuadroDeLaCuenta;
