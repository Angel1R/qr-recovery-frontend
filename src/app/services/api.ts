import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class Api {

  private http = inject(HttpClient);

  private apiURL = "https://qr-recovery-api.vercel.app/api";

  crearSolicitud(correo:string, telefono:string){

    return this.http.post<any>(
      `${this.apiURL}/create`,
      {
        correo,
        telefono
      }
    );

  }

  obtenerSolicitudes(){

    return this.http.get<any[]>(
      `${this.apiURL}/all`
    );

  }

  cancelarSolicitud(id:string){

    return this.http.put(
      `${this.apiURL}/cancel/${id}`,
      {}
    );

  }

  generarPin(qrId: string, pin: string){

    return this.http.post<any>
      (`${this.apiURL}/generate-pin`, 
      { qrId, pin }
    );

  }

  verificarPin(qrId: string, pin: string){

    return this.http.post<any>
      (`${this.apiURL}/approve`, 
      { qrId, pin }
    );
    
  }

}