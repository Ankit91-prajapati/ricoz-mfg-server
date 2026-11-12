// Standby in-memory operational store with user data isolation
// Active when MongoDB is disconnected or in offline development

export interface ProductItem {
  _id: string;
  id?: string;
  name: string;
  code: string;
  type: "FINISHED_GOOD" | "RAW_MATERIAL" | "SUB_ASSEMBLY";
  unit: string;
  price?: number;
  description?: string;
  isActive?: boolean;
}

export interface MachineItem {
  _id: string;
  id?: string;
  name: string;
  code: string;
  type: string;
  location: string;
  status: "RUNNING" | "IDLE" | "MAINTENANCE" | "OFFLINE";
  capacity?: number;
}

export interface ProductionPlanItem {
  _id: string;
  planNumber: string;
  product: ProductItem | string;
  plannedQuantity: number;
  startDate: string;
  dueDate: string;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  status: "DRAFT" | "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkOrderItem {
  _id: string;
  workOrderNumber: string;
  productionPlan?: ProductionPlanItem | string;
  product: ProductItem | string;
  plannedQuantity: number;
  producedQuantity: number;
  rejectedQuantity: number;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  status: "CREATED" | "RELEASED" | "IN_PROGRESS" | "PAUSED" | "COMPLETED" | "CANCELLED";
  startDate?: string;
  dueDate?: string;
  createdBy?: string;
  assignedTo?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OperationItem {
  _id: string;
  workOrder: WorkOrderItem | string;
  operationName: string;
  machine?: MachineItem | string;
  operatorId?: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "BLOCKED";
  plannedQuantity: number;
  goodQuantity: number;
  rejectedQuantity: number;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface QualityIssueItem {
  _id: string;
  issueNumber: string;
  workOrder: WorkOrderItem | string;
  product?: ProductItem | string;
  type: "INSPECTION" | "NON_CONFORMANCE";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "UNDER_REVIEW" | "PASSED" | "FAILED" | "CLOSED";
  defectType?: string;
  description?: string;
  correctiveAction?: string;
  quantityInspected: number;
  quantityPassed: number;
  quantityFailed: number;
  inspector?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MaintenanceOrderItem {
  _id: string;
  orderNumber: string;
  machine: MachineItem | string;
  type: "PREVENTIVE" | "CORRECTIVE" | "BREAKDOWN";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "IN_PROGRESS" | "PENDING_PARTS" | "COMPLETED" | "CANCELLED";
  title: string;
  description?: string;
  scheduledDate: string;
  assignedTo?: string;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryItem {
  _id: string;
  product: ProductItem | string;
  onHand: number;
  reserved: number;
  reorderLevel: number;
  location?: string;
  updatedAt?: string;
}

export interface SupplierItem {
  _id: string;
  name: string;
  code: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PurchaseOrderItem {
  _id: string;
  poNumber: string;
  supplier: SupplierItem | string;
  items: Array<{
    product: ProductItem | string;
    quantity: number;
    unitPrice: number;
  }>;
  orderDate: string;
  expectedDate?: string;
  status: "DRAFT" | "ORDERED" | "PARTIAL" | "RECEIVED" | "CANCELLED";
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BomItem {
  _id: string;
  product: ProductItem | string;
  components: Array<{
    component: ProductItem | string;
    quantity: number;
    unit: string;
  }>;
  isActive: boolean;
  version?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Initial catalog
const defaultProducts: ProductItem[] = [
  { _id: "prd_01", name: "High-Pressure Hydraulic Valve", code: "PRD-VALV-001", type: "FINISHED_GOOD", unit: "PCS", price: 420 },
  { _id: "prd_02", name: "Precision CNC Aluminum Flange", code: "PRD-FLNG-002", type: "FINISHED_GOOD", unit: "PCS", price: 185 },
  { _id: "prd_03", name: "Stainless Steel Shaft 25mm", code: "PRD-SHFT-003", type: "SUB_ASSEMBLY", unit: "PCS", price: 95 },
  { _id: "prd_04", name: "Heavy Duty Gearbox Casing", code: "PRD-CASE-004", type: "FINISHED_GOOD", unit: "PCS", price: 850 },
  { _id: "prd_05", name: "Grade 316 Hex Bolt M12", code: "RAW-BOLT-005", type: "RAW_MATERIAL", unit: "PCS", price: 4.5 },
  { _id: "prd_06", name: "Nitril High-Temp O-Ring", code: "RAW-RING-006", type: "RAW_MATERIAL", unit: "PCS", price: 1.2 },
];

const defaultMachines: MachineItem[] = [
  { _id: "mch_01", name: "5-Axis High-Speed CNC Mill #1", code: "CNC-001", type: "CNC_MILL", location: "Bay A - Precision", status: "RUNNING", capacity: 100 },
  { _id: "mch_02", name: "4-Axis Vertical CNC Mill #2", code: "CNC-002", type: "CNC_MILL", location: "Bay A - Precision", status: "RUNNING", capacity: 80 },
  { _id: "mch_03", name: "Automated Robotic TIG Welder", code: "ROB-WLD-01", type: "WELDING", location: "Bay B - Fabrication", status: "IDLE", capacity: 120 },
  { _id: "mch_04", name: "Hydraulic Heavy Press 200T", code: "PRS-200-01", type: "STAMPING", location: "Bay C - Forming", status: "MAINTENANCE", capacity: 60 },
  { _id: "mch_05", name: "Laser Cutting Workcell 4kW", code: "LSR-CUT-01", type: "CUTTING", location: "Bay C - Forming", status: "RUNNING", capacity: 150 },
  { _id: "mch_06", name: "CMM Optical Coordinate Inspector", code: "CMM-INS-01", type: "QUALITY", location: "Clean Lab 1", status: "RUNNING", capacity: 50 },
];

const defaultSuppliers: SupplierItem[] = [
  { _id: "sup_01", name: "Apex Metallurgical Alloys", code: "APX-01", email: "procurement@apexalloys.com", phone: "+91 22 2841 9000", address: "Plot 12, Industrial Area, Pune", isActive: true },
  { _id: "sup_02", name: "Precision Fasteners & Seals", code: "PFS-02", email: "orders@precisionfasteners.in", phone: "+91 80 4123 7890", address: "Peenya 2nd Stage, Bengaluru", isActive: true },
  { _id: "sup_03", name: "Krupp Special Steels Ltd", code: "KRP-03", email: "sales@krupp-steels.com", phone: "+91 11 4987 6543", address: "Okhla Phase III, New Delhi", isActive: true },
  { _id: "sup_04", name: "Dynamic Fluid Systems", code: "DFS-04", email: "dispatch@dynamicfluid.co.in", phone: "+91 44 2654 3210", address: "Ambattur Estate, Chennai", isActive: true },
];

class OperationalStore {
  private products: ProductItem[] = [...defaultProducts];
  private machines: MachineItem[] = [...defaultMachines];
  private suppliers: SupplierItem[] = [...defaultSuppliers];
  private productionPlans: ProductionPlanItem[] = [];
  private workOrders: WorkOrderItem[] = [];
  private operations: OperationItem[] = [];
  private qualityIssues: QualityIssueItem[] = [];
  private maintenanceOrders: MaintenanceOrderItem[] = [];
  private inventory: InventoryItem[] = [];
  private purchaseOrders: PurchaseOrderItem[] = [];
  private boms: BomItem[] = [];

  constructor() {
    this.seedBaseline();
  }

  private seedBaseline() {
    this.inventory = [
      { _id: "inv_01", product: this.products[0], onHand: 45, reserved: 10, reorderLevel: 15, location: "Bin A-101" },
      { _id: "inv_02", product: this.products[1], onHand: 120, reserved: 30, reorderLevel: 25, location: "Bin A-102" },
      { _id: "inv_03", product: this.products[2], onHand: 280, reserved: 50, reorderLevel: 60, location: "Bin B-201" },
      { _id: "inv_04", product: this.products[3], onHand: 18, reserved: 5, reorderLevel: 8, location: "Bin C-301" },
      { _id: "inv_05", product: this.products[4], onHand: 5400, reserved: 1200, reorderLevel: 1000, location: "Bin D-401" },
      { _id: "inv_06", product: this.products[5], onHand: 3200, reserved: 600, reorderLevel: 500, location: "Bin D-402" },
    ];

    this.boms = [
      {
        _id: "bom_01",
        product: this.products[0],
        components: [
          { component: this.products[2], quantity: 1, unit: "PCS" },
          { component: this.products[4], quantity: 4, unit: "PCS" },
          { component: this.products[5], quantity: 2, unit: "PCS" },
        ],
        isActive: true,
        version: "v1.0",
      },
    ];

    this.productionPlans = [
      {
        _id: "plan_01",
        planNumber: "PLAN-0001",
        product: this.products[0],
        plannedQuantity: 250,
        startDate: "2026-11-01",
        dueDate: "2026-11-20",
        priority: "NORMAL",
        status: "IN_PROGRESS",
        createdBy: "usr_sup_02",
        createdAt: new Date().toISOString(),
      },
    ];

    this.workOrders = [
      {
        _id: "wo_01",
        workOrderNumber: "WO-0001",
        productionPlan: this.productionPlans[0],
        product: this.products[0],
        plannedQuantity: 100,
        producedQuantity: 40,
        rejectedQuantity: 2,
        priority: "HIGH",
        status: "IN_PROGRESS",
        startDate: "2026-11-02",
        dueDate: "2026-11-12",
        createdBy: "usr_sup_02",
        assignedTo: "usr_op_03",
        createdAt: new Date().toISOString(),
      },
    ];
  }

  // Helper to filter items based on user authorization & isolation
  private filterByUser<T extends { createdBy?: string; assignedTo?: string; operatorId?: string; inspector?: string }>(
    items: T[],
    user?: { id: string; role: string }
  ): T[] {
    if (!user) return items;
    // Admins and supervisors can view all records across the facility
    if (user.role === "admin" || user.role === "supervisor") return items;
    // Standard users and operators only see records they created or were assigned to
    return items.filter(
      (item) =>
        item.createdBy === user.id ||
        item.assignedTo === user.id ||
        item.operatorId === user.id ||
        item.inspector === user.id
    );
  }

  // --- PRODUCTS ---
  getProducts(): ProductItem[] {
    return [...this.products];
  }

  getProductById(id: string): ProductItem | undefined {
    return this.products.find((p) => p._id === id || p.id === id);
  }

  createProduct(data: Partial<ProductItem>): ProductItem {
    const item: ProductItem = {
      _id: `prd_${Date.now()}`,
      name: data.name || "New Product",
      code: data.code || `PRD-${Date.now().toString().slice(-4)}`,
      type: data.type || "FINISHED_GOOD",
      unit: data.unit || "PCS",
      price: data.price || 0,
      description: data.description || "",
      isActive: data.isActive !== false,
    };
    this.products.unshift(item);
    return item;
  }

  // --- MACHINES ---
  getMachines(): MachineItem[] {
    return [...this.machines];
  }

  getMachineById(id: string): MachineItem | undefined {
    return this.machines.find((m) => m._id === id || m.id === id);
  }

  createMachine(data: Partial<MachineItem>): MachineItem {
    const item: MachineItem = {
      _id: `mch_${Date.now()}`,
      name: data.name || "Equipment Unit",
      code: data.code || `MCH-${Date.now().toString().slice(-4)}`,
      type: data.type || "GENERAL",
      location: data.location || "Floor Area",
      status: data.status || "IDLE",
      capacity: data.capacity || 100,
    };
    this.machines.unshift(item);
    return item;
  }

  // --- PRODUCTION PLANS (User-Isolated) ---
  getProductionPlans(user?: { id: string; role: string }): ProductionPlanItem[] {
    return this.filterByUser(this.productionPlans, user);
  }

  getProductionPlanById(id: string, user?: { id: string; role: string }): ProductionPlanItem | undefined {
    const plan = this.productionPlans.find((p) => p._id === id);
    if (!plan) return undefined;
    if (user && user.role !== "admin" && user.role !== "supervisor" && plan.createdBy && plan.createdBy !== user.id) {
      return undefined;
    }
    return plan;
  }

  createProductionPlan(data: Partial<ProductionPlanItem>, user?: { id: string; role: string }): ProductionPlanItem {
    const product = typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || this.products[0];
    const item: ProductionPlanItem = {
      _id: `plan_${Date.now()}`,
      planNumber: data.planNumber || `PLAN-${Date.now().toString().slice(-4)}`,
      product,
      plannedQuantity: Number(data.plannedQuantity) || 100,
      startDate: data.startDate || new Date().toISOString().split("T")[0],
      dueDate: data.dueDate || new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
      priority: data.priority || "NORMAL",
      status: data.status || "DRAFT",
      createdBy: user?.id || data.createdBy,
      createdAt: new Date().toISOString(),
    };
    this.productionPlans.unshift(item);
    return item;
  }

  updateProductionPlan(id: string, data: Partial<ProductionPlanItem>, user?: { id: string; role: string }): ProductionPlanItem | null {
    const idx = this.productionPlans.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    const plan = this.productionPlans[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && plan.createdBy && plan.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not own this production plan.");
    }
    const product = data.product ? (typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || plan.product) : plan.product;
    this.productionPlans[idx] = { ...plan, ...data, product, updatedAt: new Date().toISOString() };
    return this.productionPlans[idx];
  }

  deleteProductionPlan(id: string, user?: { id: string; role: string }): boolean {
    const idx = this.productionPlans.findIndex((p) => p._id === id);
    if (idx === -1) return false;
    const plan = this.productionPlans[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && plan.createdBy && plan.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not own this production plan.");
    }
    this.productionPlans.splice(idx, 1);
    return true;
  }

  // --- WORK ORDERS (User-Isolated) ---
  getWorkOrders(user?: { id: string; role: string }): WorkOrderItem[] {
    return this.filterByUser(this.workOrders, user);
  }

  getWorkOrderById(id: string, user?: { id: string; role: string }): WorkOrderItem | undefined {
    const wo = this.workOrders.find((w) => w._id === id);
    if (!wo) return undefined;
    if (user && user.role !== "admin" && user.role !== "supervisor" && wo.createdBy && wo.createdBy !== user.id && wo.assignedTo !== user.id) {
      return undefined;
    }
    return wo;
  }

  createWorkOrder(data: Partial<WorkOrderItem>, user?: { id: string; role: string }): WorkOrderItem {
    const product = typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || this.products[0];
    const item: WorkOrderItem = {
      _id: `wo_${Date.now()}`,
      workOrderNumber: data.workOrderNumber || `WO-${Date.now().toString().slice(-4)}`,
      product,
      productionPlan: data.productionPlan,
      plannedQuantity: Number(data.plannedQuantity) || 50,
      producedQuantity: Number(data.producedQuantity) || 0,
      rejectedQuantity: Number(data.rejectedQuantity) || 0,
      priority: data.priority || "NORMAL",
      status: data.status || "CREATED",
      startDate: data.startDate,
      dueDate: data.dueDate,
      createdBy: user?.id || data.createdBy,
      assignedTo: data.assignedTo,
      createdAt: new Date().toISOString(),
    };
    this.workOrders.unshift(item);
    return item;
  }

  updateWorkOrder(id: string, data: Partial<WorkOrderItem>, user?: { id: string; role: string }): WorkOrderItem | null {
    const idx = this.workOrders.findIndex((w) => w._id === id);
    if (idx === -1) return null;
    const wo = this.workOrders[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && wo.createdBy && wo.createdBy !== user.id && wo.assignedTo !== user.id) {
      throw new Error("FORBIDDEN: You do not have permission to modify this work order.");
    }
    const product = data.product ? (typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || wo.product) : wo.product;
    this.workOrders[idx] = { ...wo, ...data, product, updatedAt: new Date().toISOString() };
    return this.workOrders[idx];
  }

  deleteWorkOrder(id: string, user?: { id: string; role: string }): boolean {
    const idx = this.workOrders.findIndex((w) => w._id === id);
    if (idx === -1) return false;
    const wo = this.workOrders[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && wo.createdBy && wo.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not own this work order.");
    }
    this.workOrders.splice(idx, 1);
    return true;
  }

  // --- OPERATIONS (User-Isolated) ---
  getOperations(user?: { id: string; role: string }): OperationItem[] {
    return this.filterByUser(this.operations, user);
  }

  createOperation(data: Partial<OperationItem>, user?: { id: string; role: string }): OperationItem {
    const wo = typeof data.workOrder === "object" ? data.workOrder : this.getWorkOrderById(String(data.workOrder)) || this.workOrders[0];
    const machine = data.machine ? (typeof data.machine === "object" ? data.machine : this.getMachineById(String(data.machine))) : undefined;
    const item: OperationItem = {
      _id: `op_${Date.now()}`,
      workOrder: wo,
      operationName: data.operationName || "Machining Operation",
      machine,
      operatorId: user?.id || data.operatorId,
      status: data.status || "NOT_STARTED",
      plannedQuantity: Number(data.plannedQuantity) || 0,
      goodQuantity: Number(data.goodQuantity) || 0,
      rejectedQuantity: Number(data.rejectedQuantity) || 0,
      notes: data.notes,
      createdBy: user?.id || data.createdBy,
      createdAt: new Date().toISOString(),
    };
    this.operations.unshift(item);
    return item;
  }

  updateOperation(id: string, data: Partial<OperationItem>): OperationItem | null {
    const idx = this.operations.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    this.operations[idx] = { ...this.operations[idx], ...data, updatedAt: new Date().toISOString() };
    return this.operations[idx];
  }

  deleteOperation(id: string): boolean {
    const idx = this.operations.findIndex((o) => o._id === id);
    if (idx === -1) return false;
    this.operations.splice(idx, 1);
    return true;
  }

  // --- QUALITY ISSUES (User-Isolated) ---
  getQualityIssues(user?: { id: string; role: string }): QualityIssueItem[] {
    return this.filterByUser(this.qualityIssues, user);
  }

  createQualityIssue(data: Partial<QualityIssueItem>, user?: { id: string; role: string }): QualityIssueItem {
    const wo = typeof data.workOrder === "object" ? data.workOrder : this.getWorkOrderById(String(data.workOrder)) || this.workOrders[0];
    const product = data.product ? (typeof data.product === "object" ? data.product : this.getProductById(String(data.product))) : (typeof wo === "object" ? wo.product : undefined);
    const item: QualityIssueItem = {
      _id: `qi_${Date.now()}`,
      issueNumber: data.issueNumber || `QI-${Date.now().toString().slice(-4)}`,
      workOrder: wo,
      product: product as ProductItem,
      type: data.type || "NON_CONFORMANCE",
      severity: data.severity || "MEDIUM",
      status: data.status || "OPEN",
      defectType: data.defectType || "Surface finish",
      description: data.description,
      correctiveAction: data.correctiveAction,
      quantityInspected: Number(data.quantityInspected) || 0,
      quantityPassed: Number(data.quantityPassed) || 0,
      quantityFailed: Number(data.quantityFailed) || 0,
      inspector: user?.id || data.inspector,
      createdBy: user?.id,
      createdAt: new Date().toISOString(),
    };
    this.qualityIssues.unshift(item);
    return item;
  }

  updateQualityIssue(id: string, data: Partial<QualityIssueItem>): QualityIssueItem | null {
    const idx = this.qualityIssues.findIndex((q) => q._id === id);
    if (idx === -1) return null;
    this.qualityIssues[idx] = { ...this.qualityIssues[idx], ...data, updatedAt: new Date().toISOString() };
    return this.qualityIssues[idx];
  }

  deleteQualityIssue(id: string): boolean {
    const idx = this.qualityIssues.findIndex((q) => q._id === id);
    if (idx === -1) return false;
    this.qualityIssues.splice(idx, 1);
    return true;
  }

  // --- MAINTENANCE WORK ORDERS ---
  getMaintenanceOrders(user?: { id: string; role: string }): MaintenanceOrderItem[] {
    return this.filterByUser(this.maintenanceOrders, user);
  }

  createMaintenanceOrder(data: Partial<MaintenanceOrderItem>, user?: { id: string; role: string }): MaintenanceOrderItem {
    const machine = typeof data.machine === "object" ? data.machine : this.getMachineById(String(data.machine)) || this.machines[0];
    const item: MaintenanceOrderItem = {
      _id: `mwo_${Date.now()}`,
      orderNumber: data.orderNumber || `MWO-${Date.now().toString().slice(-4)}`,
      machine,
      type: data.type || "PREVENTIVE",
      priority: data.priority || "MEDIUM",
      status: data.status || "OPEN",
      title: data.title || "Routine Maintenance",
      description: data.description,
      scheduledDate: data.scheduledDate || new Date().toISOString().split("T")[0],
      assignedTo: data.assignedTo,
      notes: data.notes,
      createdBy: user?.id,
      createdAt: new Date().toISOString(),
    };
    this.maintenanceOrders.unshift(item);
    return item;
  }

  updateMaintenanceOrder(id: string, data: Partial<MaintenanceOrderItem>): MaintenanceOrderItem | null {
    const idx = this.maintenanceOrders.findIndex((m) => m._id === id);
    if (idx === -1) return null;
    this.maintenanceOrders[idx] = { ...this.maintenanceOrders[idx], ...data, updatedAt: new Date().toISOString() };
    return this.maintenanceOrders[idx];
  }

  deleteMaintenanceOrder(id: string): boolean {
    const idx = this.maintenanceOrders.findIndex((m) => m._id === id);
    if (idx === -1) return false;
    this.maintenanceOrders.splice(idx, 1);
    return true;
  }

  // --- INVENTORY ---
  getInventory(): InventoryItem[] {
    return [...this.inventory];
  }

  createInventory(data: Partial<InventoryItem>): InventoryItem {
    const product = typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || this.products[0];
    const item: InventoryItem = {
      _id: `inv_${Date.now()}`,
      product,
      onHand: Number(data.onHand) || 0,
      reserved: Number(data.reserved) || 0,
      reorderLevel: Number(data.reorderLevel) || 10,
      location: data.location || "Warehouse A",
      updatedAt: new Date().toISOString(),
    };
    this.inventory.unshift(item);
    return item;
  }

  updateInventory(id: string, data: Partial<InventoryItem>): InventoryItem | null {
    const idx = this.inventory.findIndex((i) => i._id === id);
    if (idx === -1) return null;
    this.inventory[idx] = { ...this.inventory[idx], ...data, updatedAt: new Date().toISOString() };
    return this.inventory[idx];
  }

  // --- SUPPLIERS (Certified Company Network + User Isolation) ---
  getSuppliers(user?: { id: string; role: string }): SupplierItem[] {
    if (!user || user.role === "admin" || user.role === "supervisor") {
      return [...this.suppliers];
    }
    // Standard users only see verified company vendors and vendors they created themselves
    return this.suppliers.filter((s) => !s.createdBy || s.createdBy === user.id);
  }

  getSupplierById(id: string): SupplierItem | undefined {
    return this.suppliers.find((s) => s._id === id);
  }

  createSupplier(data: Partial<SupplierItem>, user?: { id: string; role: string }): SupplierItem {
    const item: SupplierItem = {
      _id: `sup_${Date.now()}`,
      name: data.name || "Vendor Partner",
      code: data.code || `SUP-${Date.now().toString().slice(-4)}`,
      email: data.email,
      phone: data.phone,
      address: data.address,
      isActive: data.isActive !== false,
      createdBy: user?.id,
      createdAt: new Date().toISOString(),
    };
    this.suppliers.unshift(item);
    return item;
  }

  updateSupplier(id: string, data: Partial<SupplierItem>, user?: { id: string; role: string }): SupplierItem | null {
    const idx = this.suppliers.findIndex((s) => s._id === id);
    if (idx === -1) return null;
    const sup = this.suppliers[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && sup.createdBy && sup.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not have permission to modify this supplier record.");
    }
    this.suppliers[idx] = { ...sup, ...data, updatedAt: new Date().toISOString() };
    return this.suppliers[idx];
  }

  deleteSupplier(id: string, user?: { id: string; role: string }): boolean {
    const idx = this.suppliers.findIndex((s) => s._id === id);
    if (idx === -1) return false;
    const sup = this.suppliers[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && sup.createdBy && sup.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not have permission to delete this supplier record.");
    }
    this.suppliers.splice(idx, 1);
    return true;
  }

  // --- PURCHASE ORDERS (User-Isolated) ---
  getPurchaseOrders(user?: { id: string; role: string }): PurchaseOrderItem[] {
    return this.filterByUser(this.purchaseOrders, user);
  }

  createPurchaseOrder(data: Partial<PurchaseOrderItem>, user?: { id: string; role: string }): PurchaseOrderItem {
    const supplier = typeof data.supplier === "object" ? data.supplier : this.getSupplierById(String(data.supplier)) || this.suppliers[0];
    const item: PurchaseOrderItem = {
      _id: `po_${Date.now()}`,
      poNumber: data.poNumber || `PO-${Date.now().toString().slice(-4)}`,
      supplier,
      items: data.items || [],
      orderDate: data.orderDate || new Date().toISOString().split("T")[0],
      expectedDate: data.expectedDate,
      status: data.status || "DRAFT",
      createdBy: user?.id,
      createdAt: new Date().toISOString(),
    };
    this.purchaseOrders.unshift(item);
    return item;
  }

  updatePurchaseOrder(id: string, data: Partial<PurchaseOrderItem>, user?: { id: string; role: string }): PurchaseOrderItem | null {
    const idx = this.purchaseOrders.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    const po = this.purchaseOrders[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && po.createdBy && po.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not have permission to modify this purchase order.");
    }
    this.purchaseOrders[idx] = { ...po, ...data, updatedAt: new Date().toISOString() };
    return this.purchaseOrders[idx];
  }

  deletePurchaseOrder(id: string, user?: { id: string; role: string }): boolean {
    const idx = this.purchaseOrders.findIndex((p) => p._id === id);
    if (idx === -1) return false;
    const po = this.purchaseOrders[idx];
    if (user && user.role !== "admin" && user.role !== "supervisor" && po.createdBy && po.createdBy !== user.id) {
      throw new Error("FORBIDDEN: You do not own this purchase order.");
    }
    this.purchaseOrders.splice(idx, 1);
    return true;
  }

  // --- BOM (Bill of Materials) ---
  getBoms(): BomItem[] {
    return [...this.boms];
  }

  createBom(data: Partial<BomItem>, user?: { id: string; role: string }): BomItem {
    const product = typeof data.product === "object" ? data.product : this.getProductById(String(data.product)) || this.products[0];
    const item: BomItem = {
      _id: `bom_${Date.now()}`,
      product,
      components: data.components || [],
      isActive: data.isActive !== false,
      version: data.version || "v1.0",
      createdBy: user?.id,
      createdAt: new Date().toISOString(),
    };
    this.boms.unshift(item);
    return item;
  }

  updateBom(id: string, data: Partial<BomItem>): BomItem | null {
    const idx = this.boms.findIndex((b) => b._id === id);
    if (idx === -1) return null;
    this.boms[idx] = { ...this.boms[idx], ...data, updatedAt: new Date().toISOString() };
    return this.boms[idx];
  }

  deleteBom(id: string): boolean {
    const idx = this.boms.findIndex((b) => b._id === id);
    if (idx === -1) return false;
    this.boms.splice(idx, 1);
    return true;
  }
}

export const operationalStore = new OperationalStore();
