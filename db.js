import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const DB_FILE = path.resolve('database.json');

// Estado inicial por defecto de la base de datos
const INITIAL_STATE = {
  users: [
    {
      username: 'joaquin',
      password: 'joaquin123',
      name: 'Joaquín',
      phone: '+543855720899',
      role: 'Cliente'
    },
    {
      username: 'contador',
      password: 'admin123',
      name: 'Contador Validador',
      phone: '+543816490060',
      role: 'Contador'
    }
  ],
  requests: []
};

class JSONDatabase {
  constructor() {
    this.queue = Promise.resolve();
  }

  async _read() {
    try {
      if (!existsSync(DB_FILE)) {
        await this._write(INITIAL_STATE);
        return JSON.parse(JSON.stringify(INITIAL_STATE));
      }
      const content = await fs.readFile(DB_FILE, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error("Error al leer la base de datos:", error);
      return JSON.parse(JSON.stringify(INITIAL_STATE));
    }
  }

  async _write(data) {
    await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  // Operaciones seguras en hilo único a través de encadenamiento de Promesas (evita race conditions)
  async execute(operationFn) {
    return new Promise((resolve, reject) => {
      this.queue = this.queue.then(async () => {
        try {
          const data = await this._read();
          const result = await operationFn(data);
          await this._write(data);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  // APIs del modelo de datos
  async getUsers() {
    return this.execute(data => data.users);
  }

  async findUser(username, password) {
    return this.execute(data => 
      data.users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password)
    );
  }

  async getRequests() {
    return this.execute(data => data.requests);
  }

  async createRequest({ clientName, clientPhone, amount, description }) {
    return this.execute(data => {
      const newRequest = {
        id: 'req_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
        clientName,
        clientPhone,
        amount: parseFloat(amount) || 0,
        description: description || 'Sin descripción',
        status: 'Pendiente',
        createdAt: new Date().toISOString(),
        resolvedAt: null,
        resolvedBy: null
      };
      data.requests.push(newRequest);
      return newRequest;
    });
  }

  async updateRequestStatus(id, status, resolvedBy) {
    return this.execute(data => {
      const req = data.requests.find(r => r.id === id);
      if (!req) throw new Error("Solicitud no encontrada");
      req.status = status; // 'Aprobada' | 'Rechazada'
      req.resolvedAt = new Date().toISOString();
      req.resolvedBy = resolvedBy;
      return req;
    });
  }
}

export const db = new JSONDatabase();
export default db;
