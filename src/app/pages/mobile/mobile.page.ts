import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { Api } from 'src/app/services/api';

@Component({
  selector: 'app-mobile',
  templateUrl: './mobile.page.html',
  styleUrls: ['./mobile.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule]
})
export class MobilePage {
  private api = inject(Api);

  pinGenerado = "";
  qrId = "";
  mensajeError = "";
  cargando = false;

  async escanearQR() {
    this.mensajeError = "";
    this.pinGenerado = "";

    try {
      // 1. Solicitar permisos de cámara nativos
      const permisos = await BarcodeScanner.requestPermissions();
      if (permisos.camera !== 'granted') {
        this.mensajeError = "Se requieren permisos de cámara para escanear.";
        return;
      }

      // 2. Levantar el escáner nativo
      this.cargando = true;
      const resultado = await BarcodeScanner.scan();
      
      if (!resultado.barcodes.length) {
        this.cargando = false;
        return;
      }

      const contenido = resultado.barcodes[0].displayValue;
      if (!contenido) {
        this.cargando = false;
        return;
      }

      // 3. Extraer y procesar los datos del QR stringificado con manejo de excepciones por si escanean un QR ajeno
      try {
        const datos = JSON.parse(contenido);
        this.qrId = datos.qrId;
      } catch (e) {
        this.mensajeError = "El código QR escaneado no pertenece a esta aplicación.";
        this.cargando = false;
        return;
      }

      if (!this.qrId) {
        this.mensajeError = "Código QR inválido o corrupto.";
        this.cargando = false;
        return;
      }

      // 4. Generar el PIN numérico
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      this.pinGenerado = numeroAleatorio.toString();

      // Mandamos el QR y el PIN generado al backend al mismo tiempo
      this.api.generarPin(this.qrId, this.pinGenerado).subscribe({
        next: (resp) => {
          this.cargando = false;
        },
        error: (err) => {
          console.error(err);
          this.mensajeError = err.error?.mensaje || "El QR expiró o ya fue procesado.";
          this.cargando = false;
        }
      });

    } catch (error) {
      console.error(error);
      this.mensajeError = "Ocurrió un error al activar el escáner.";
      this.cargando = false;
    }
  }

  /**
   * Restablece el estado de la pantalla para permitir al usuario
   * regresar al menú principal y escanear una nueva solicitud.
   */
  regresarAlInicio() {
    this.pinGenerado = "";
    this.qrId = "";
    this.mensajeError = "";
    this.cargando = false;
  }
}