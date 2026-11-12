// Standby read-only metadata provider when MongoDB is not connected

export interface AdminUserRecord {
  _id: string;
  id: string;
  username: string;
  name: string;
  email: string;
  role: "admin" | "user" | "operator" | "supervisor";
  isActive: boolean;
  isemailVerified: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  _id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetResource: string;
  targetId?: string;
  outcome: "SUCCESS" | "FAILURE" | "WARNING";
  ipAddress?: string;
  details?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface PlantSettingsRecord {
  key: string;
  plantName: string;
  plantCode: string;
  timezone: string;
  contactEmail: string;
  maintenanceWindow: string;
  systemBanner?: string;
  autoBackups: boolean;
  mfaEnforced: boolean;
  sessionTimeoutMinutes: number;
  updatedBy: string;
  updatedAt: string;
}

// Default baseline for offline read diagnostics only (never used for non-persistent writes)
const defaultUsers: AdminUserRecord[] = [
  {
    _id: "usr_admin_01",
    id: "usr_admin_01",
    username: "system.admin",
    name: "System Administrator",
    email: "admin@ricoz.mfg",
    role: "admin",
    isActive: true,
    isemailVerified: true,
    createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
  },
  {
    _id: "usr_sup_02",
    id: "usr_sup_02",
    username: "rajesh.kumar",
    name: "Rajesh Kumar",
    email: "rajesh.k@ricoz.mfg",
    role: "supervisor",
    isActive: true,
    isemailVerified: true,
    createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
  },
  {
    _id: "usr_op_03",
    id: "usr_op_03",
    username: "anita.sharma",
    name: "Anita Sharma",
    email: "anita.s@ricoz.mfg",
    role: "operator",
    isActive: true,
    isemailVerified: true,
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    _id: "usr_op_04",
    id: "usr_op_04",
    username: "vikram.patel",
    name: "Vikram Patel",
    email: "vikram.p@ricoz.mfg",
    role: "operator",
    isActive: false,
    isemailVerified: false,
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
  {
    _id: "usr_gen_05",
    id: "usr_gen_05",
    username: "priya.mehta",
    name: "Priya Mehta",
    email: "priya.m@ricoz.mfg",
    role: "user",
    isActive: true,
    isemailVerified: true,
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
];

const defaultSettings: PlantSettingsRecord = {
  key: "global_config",
  plantName: "Ricoz Manufacturing Facility #1",
  plantCode: "RICOZ-PLANT-01",
  timezone: "Asia/Kolkata",
  contactEmail: "operations@ricoz.mfg",
  maintenanceWindow: "Sunday 02:00 - 06:00 IST",
  systemBanner: "",
  autoBackups: true,
  mfaEnforced: false,
  sessionTimeoutMinutes: 60,
  updatedBy: "System Administrator",
  updatedAt: new Date().toISOString(),
};

const defaultLogs: AuditLogRecord[] = [
  {
    _id: "log_init_01",
    actorId: "usr_admin_01",
    actorEmail: "admin@ricoz.mfg",
    action: "SYSTEM_INITIALIZATION",
    targetResource: "SYSTEM",
    outcome: "SUCCESS",
    ipAddress: "127.0.0.1",
    details: "Ricoz MFG administrative services initialized",
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
];

class MemoryStore {
  private users: AdminUserRecord[] = [...defaultUsers];
  private settings: PlantSettingsRecord = { ...defaultSettings };
  private auditLogs: AuditLogRecord[] = [...defaultLogs];

  // READ & WRITE methods for admin store
  getUsers(): AdminUserRecord[] {
    return [...this.users];
  }

  getUserById(id: string): AdminUserRecord | undefined {
    return this.users.find(
      (u) =>
        u._id === id ||
        u.id === id ||
        u.email.toLowerCase() === id.toLowerCase() ||
        (u.username && u.username.toLowerCase() === id.toLowerCase())
    );
  }

  updateUserRole(id: string, role: "admin" | "user" | "operator" | "supervisor"): AdminUserRecord | undefined {
    let user = this.users.find(
      (u) =>
        u._id === id ||
        u.id === id ||
        u.email.toLowerCase() === id.toLowerCase() ||
        (u.username && u.username.toLowerCase() === id.toLowerCase())
    );
    if (!user && (id.includes("@") || id.startsWith("usr_") || id.startsWith("user_"))) {
      const email = id.includes("@") ? id.toLowerCase().trim() : `${id.toLowerCase()}@ricoz.mfg`;
      user = {
        _id: id.startsWith("usr_") || id.startsWith("user_") ? id : `usr_${id.replace(/[^a-zA-Z0-9]/g, "_")}`,
        id: id.startsWith("usr_") || id.startsWith("user_") ? id : `usr_${id.replace(/[^a-zA-Z0-9]/g, "_")}`,
        username: email.split("@")[0],
        name: email.split("@")[0],
        email,
        role,
        isActive: true,
        isemailVerified: true,
        createdAt: new Date().toISOString(),
      };
      this.users.push(user);
      return { ...user };
    }
    if (user) {
      user.role = role;
      return { ...user };
    }
    return undefined;
  }

  updateUserStatus(id: string, isActive: boolean): AdminUserRecord | undefined {
    let user = this.users.find(
      (u) =>
        u._id === id ||
        u.id === id ||
        u.email.toLowerCase() === id.toLowerCase() ||
        (u.username && u.username.toLowerCase() === id.toLowerCase())
    );
    if (!user && (id.includes("@") || id.startsWith("usr_") || id.startsWith("user_"))) {
      const email = id.includes("@") ? id.toLowerCase().trim() : `${id.toLowerCase()}@ricoz.mfg`;
      user = {
        _id: id.startsWith("usr_") || id.startsWith("user_") ? id : `usr_${id.replace(/[^a-zA-Z0-9]/g, "_")}`,
        id: id.startsWith("usr_") || id.startsWith("user_") ? id : `usr_${id.replace(/[^a-zA-Z0-9]/g, "_")}`,
        username: email.split("@")[0],
        name: email.split("@")[0],
        email,
        role: "user",
        isActive,
        isemailVerified: true,
        createdAt: new Date().toISOString(),
      };
      this.users.push(user);
      return { ...user };
    }
    if (user) {
      user.isActive = isActive;
      return { ...user };
    }
    return undefined;
  }

  getSettings(): PlantSettingsRecord {
    return { ...this.settings };
  }

  updateSettings(data: Partial<PlantSettingsRecord>): PlantSettingsRecord {
    this.settings = {
      ...this.settings,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    return { ...this.settings };
  }

  getAuditLogs(query?: { action?: string; outcome?: string; search?: string; limit?: number }): AuditLogRecord[] {
    let result = [...this.auditLogs];
    if (query?.action) {
      result = result.filter((l) => l.action.toLowerCase() === query.action?.toLowerCase());
    }
    if (query?.outcome) {
      result = result.filter((l) => l.outcome === query.outcome);
    }
    if (query?.search) {
      const s = query.search.toLowerCase();
      result = result.filter(
        (l) =>
          l.actorEmail.toLowerCase().includes(s) ||
          l.action.toLowerCase().includes(s) ||
          l.targetResource.toLowerCase().includes(s) ||
          (l.details && l.details.toLowerCase().includes(s))
      );
    }
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return result.slice(0, query?.limit || 50);
  }

  addAuditLog(entry: Omit<AuditLogRecord, "_id" | "createdAt">): AuditLogRecord {
    const newLog: AuditLogRecord = {
      ...entry,
      _id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(newLog);
    return newLog;
  }
}

export const adminStore = new MemoryStore();
