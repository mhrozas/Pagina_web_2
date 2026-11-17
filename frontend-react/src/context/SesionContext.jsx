import { createContext, useContext, useState } from 'react';

export const CLAVE_SESION = 'chstore_sesion';
export const CLAVE_TOKEN = 'chstore_token'; // Nueva clave para guardar tu Token JWT

// Aseguramos que reconozca el rol "ADMIN" que configuraste en tu backend Java
const PERFILES_PANEL = ['ADMIN', 'Administrador', 'Vendedor'];

const SesionContext = createContext(null);

function leerSesion() {
    try {
        const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));
        const token = localStorage.getItem(CLAVE_TOKEN);
        // Si hay sesión y token guardado, mantenemos la sesión abierta
        return sesion && token ? sesion : null;
    } catch {
        return null;
    }
}

export function puedeEntrarAlPanel(sesion) {
    // Verificamos si el usuario tiene rol autorizado
    return Boolean(sesion) && PERFILES_PANEL.includes(sesion.rol);
}

export function SesionProvider({ children }) {
    const [sesion, setSesion] = useState(leerSesion);

    /**
     * Se conecta a tu backend Spring Boot (puerto 8081)
     */
    const iniciarSesion = async (correo, password) => {
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8081/api';
            
            // Hacemos el POST al endpoint de login que creaste en Spring Boot
            const response = await fetch(`${apiUrl}/usuarios/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // El frontend envía "password" pero tu Java espera "contrasena"
                body: JSON.stringify({ correo: correo, contrasena: password }) 
            });

            if (response.ok) {
                // Tu backend devuelve el token JWT directamente como texto
                const token = await response.text();

                // Decodificamos el JWT para extraer el correo y el rol
                const payloadCodificado = token.split('.')[1];
                const payload = JSON.parse(atob(payloadCodificado));
                
                const nuevaSesion = {
                    correo: payload.sub,
                    rol: payload.rol // Aquí lee el rol (ej: "ADMIN")
                };

                // Guardamos el token y los datos en el navegador (Persistencia)
                localStorage.setItem(CLAVE_TOKEN, token);
                localStorage.setItem(CLAVE_SESION, JSON.stringify(nuevaSesion));
                
                setSesion(nuevaSesion);
                return { exito: true, sesion: nuevaSesion };
            } else {
                return { exito: false, mensaje: 'Correo o contraseña incorrectos' };
            }
        } catch (error) {
            console.error("Error en login:", error);
            return { exito: false, mensaje: 'Error al conectar con el servidor de Spring Boot' };
        }
    };

    const cerrarSesion = () => {
        // Al cerrar sesión, limpiamos el token de seguridad
        localStorage.removeItem(CLAVE_SESION);
        localStorage.removeItem(CLAVE_TOKEN);
        setSesion(null);
    };

    return (
        <SesionContext.Provider value={{ sesion, iniciarSesion, cerrarSesion }}>
            {children}
        </SesionContext.Provider>
    );
}

export function useSesion() {
    return useContext(SesionContext);
}