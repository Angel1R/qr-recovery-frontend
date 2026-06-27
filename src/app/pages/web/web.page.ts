import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api } from 'src/app/services/api';
import QRCode from 'qrcode';

@Component({
  selector: 'app-web',
  templateUrl: './web.page.html',
  styleUrls: ['./web.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class WebPage implements OnInit, OnDestroy {
  private api = inject(Api);

  // UI Control
  metodoSeleccionado: 'correo' | 'telefono' = 'correo';
  mensajeError = "";
  cargando = false;

  ladas = [
    { codigo: '+52', pais: 'MX' },
    { codigo: '+1', pais: 'US/CA' },
    { codigo: '+34', pais: 'ES' },
    { codigo: '+57', pais: 'CO' },
    { codigo: '+54', pais: 'AR' },
    { codigo: '+56', pais: 'CL' }
  ];
  ladaSeleccionada = '+52';

  correo = "";
  telefono = "";
  qrString = "";
  requestActual: any = null;
  solicitudes: any[] = [];
  pinIntroducido = "";
  autenticadoExitosamente = false;
  mostrarPantallaPin = false;
  mensajePinError = "";
  pinCorrectoGuardado = "";
  
  // Variable para guardar nuestro temporizador
  private intervaloPolling: any;

  private resetearFormulario() {
    this.qrString = "";
    this.requestActual = null;
    this.correo = "";
    this.telefono = "";
    this.mostrarPantallaPin = false;
    this.pinIntroducido = "";
    this.mensajePinError = "";
  }

  ngOnInit() {
    this.cargarSolicitudes();
    this.iniciarPolling(); // Arrancamos la actualización automática
  }

  // Buenas prácticas: limpiar el temporizador si el componente se destruye
  ngOnDestroy() {
    if (this.intervaloPolling) {
      clearInterval(this.intervaloPolling);
    }
  }

  // Pregunta al servidor cada 5 segundos para actualizar la tabla y el QR
  iniciarPolling() {
    this.intervaloPolling = setInterval(() => {
      
      // OPTIMIZACIÓN: Solo hacemos la petición en segundo plano 
      // si hay una solicitud de recuperación activa esperando ser escaneada.
      if (this.requestActual && this.requestActual.status === 'Pendiente') {
        this.cargarSolicitudes();
      }
      
    }, 5000);
  }

  cambiarMetodo(metodo: 'correo' | 'telefono') {
    this.metodoSeleccionado = metodo;
    this.mensajeError = "";
  }

  generarQR() {
    this.mensajeError = "";
    
    // Resetear estados de éxito anteriores antes de generar uno nuevo
    this.autenticadoExitosamente = false;
    this.mostrarPantallaPin = false;
    this.pinIntroducido = "";
    this.mensajePinError = "";

    // ... (Mantiene tus validaciones de correo/teléfono intactas) ...

    this.cargando = true;
    const enviarCorreo = this.metodoSeleccionado === 'correo' ? this.correo.trim() : "";
    const enviarTelefono = this.metodoSeleccionado === 'telefono' ? `${this.ladaSeleccionada}${this.telefono.trim()}` : "";

    this.api.crearSolicitud(enviarCorreo, enviarTelefono).subscribe({
      next: async (resp) => {
        this.requestActual = resp;
        this.cargarSolicitudes();

        const qrData = JSON.stringify({ qrId: resp.qrId });
        this.qrString = await QRCode.toDataURL(qrData);
        this.cargando = false;
      },
      error: (err) => {
        console.error(err);
        this.mensajeError = err.error?.mensaje || "Error al conectar con el servidor.";
        this.cargando = false;
      }
    });
  }

  cargarSolicitudes() {
    this.api.obtenerSolicitudes().subscribe({
      next: (resp) => {
        this.solicitudes = resp && resp.length > 0 ? [resp[0]] : [];
        
        if (this.solicitudes.length > 0) {
          const ultimaReq = this.solicitudes[0];

          // Si el móvil escaneó, pasamos al estado 'Escaneado' (Pide el PIN, no aprueba directo)
          if (ultimaReq.status === 'Escaneado' && this.requestActual && !this.autenticadoExitosamente) {
            this.qrString = ""; 
            this.mostrarPantallaPin = true;
          }

          // Si se aprueba exitosamente desde el flujo del PIN
          if (ultimaReq.status === 'Aprobado' && this.requestActual?._id === ultimaReq._id) {
            this.autenticadoExitosamente = true;
            this.mostrarPantallaPin = false;
          }

          if (ultimaReq.status === 'Cancelado' && this.requestActual?._id === ultimaReq._id) {
            this.resetearFormulario();
          }
        }
      },
      error: (err) => console.error(err)
    });
  }

  verificarPin() {
    this.mensajePinError = "";

    if (!this.pinIntroducido || this.pinIntroducido.length < 6) {
      this.mensajePinError = "Por favor introduce el código completo de 6 dígitos.";
      return;
    }

    this.cargando = true;
    // Enviamos el PIN introducido al servidor para comprobar si coincide
    this.api.verificarPin(this.requestActual.qrId, this.pinIntroducido.trim()).subscribe({
      next: (resp) => {
        this.autenticadoExitosamente = true;
        this.mostrarPantallaPin = false;
        this.cargando = false;
        this.cargarSolicitudes();
      },
      error: (err) => {
        console.error(err);
        this.mensajePinError = err.error?.mensaje || "Código de seguridad incorrecto.";
        this.cargando = false;
      }
    });
  }

  cancelar(id: string) {
    if (!id) return;
    this.cargando = true;

    this.api.cancelarSolicitud(id).subscribe({
      next: () => {
        if (this.requestActual && this.requestActual._id === id) {
          this.qrString = "";
          this.requestActual = null;
          this.correo = "";
          this.telefono = "";
        }
        this.cargarSolicitudes();
        this.cargando = false;
      },
      error: (err) => {
        console.error(err);
        this.mensajeError = "No se pudo procesar la cancelación.";
        this.cargando = false;
      }
    });
  }
}