import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir archivos estáticos del frontend de React (desde la carpeta 'dist')
app.use(express.static(path.join(__dirname, 'dist')));

// --- RUTAS DE LA API ---

// 1. Iniciar sesión / Autenticación
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
  }

  try {
    const user = await db.findUser(username, password);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    
    // Retornamos los datos seguros del usuario (sin contraseña)
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// 2. Obtener todas las solicitudes
app.get('/api/requests', async (req, res) => {
  try {
    const requests = await db.getRequests();
    // Ordenar de más reciente a más antiguo
    const sorted = [...requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(sorted);
  } catch (error) {
    console.error("Error al obtener solicitudes:", error);
    res.status(500).json({ error: 'Error al obtener las solicitudes' });
  }
});

// 3. Crear una nueva solicitud (Cliente Joaquín)
app.post('/api/requests', async (req, res) => {
  const { clientName, clientPhone, amount, description } = req.body;
  
  if (!clientName || !clientPhone) {
    return res.status(400).json({ error: 'Datos del cliente incompletos' });
  }

  try {
    const newRequest = await db.createRequest({
      clientName,
      clientPhone,
      amount,
      description
    });
    res.status(201).json(newRequest);
  } catch (error) {
    console.error("Error al crear solicitud:", error);
    res.status(500).json({ error: 'Error al procesar la solicitud' });
  }
});

// 4. Resolver solicitud (Aprobar / Rechazar - Contador)
app.post('/api/requests/:id/resolve', async (req, res) => {
  const { id } = req.params;
  const { status, resolvedBy } = req.body;

  if (!status || !['Aprobada', 'Rechazada'].includes(status)) {
    return res.status(400).json({ error: 'Estado de resolución inválido' });
  }
  if (!resolvedBy) {
    return res.status(400).json({ error: 'Nombre del validador es requerido' });
  }

  try {
    const updatedRequest = await db.updateRequestStatus(id, status, resolvedBy);
    res.json(updatedRequest);
  } catch (error) {
    console.error("Error al resolver solicitud:", error);
    res.status(500).json({ error: error.message || 'Error al actualizar el estado' });
  }
});

// 5. Redireccionar cualquier otra petición al frontend (Single Page Application fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🚀 Servidor iniciado en http://localhost:${PORT}`);
  console.log(`📱 Optimizado para móviles y listo para usar!`);
  console.log(`==================================================`);
});
