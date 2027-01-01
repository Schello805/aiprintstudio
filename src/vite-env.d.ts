/// <reference types="vite/client" />

interface Window {
  desktop?: {
    getVersion: () => Promise<string>;
    getAppMetrics: () => Promise<{
      cpuPercent: number;
      ramMb: number;
      totalMemoryMb: number;
      processCount: number;
      freeStorageBytes: number;
      totalStorageBytes: number;
    }>;
    checkForUpdate: () => Promise<{ currentVersion: string; latestVersion: string; available: boolean; url: string; directDownload: boolean }>;
    installUpdate: (downloadUrl: string) => Promise<{ installed: boolean; message: string }>;
    onUpdateProgress: (callback: (progress: {
      phase: "downloading" | "verifying" | "installing" | "ready" | "error";
      detail: string;
      percent: number;
    }) => void) => () => void;
    getSettingsStatus: () => Promise<{
      openAiConfigured: boolean;
      openAiStored: boolean;
      modelSetupAccepted: boolean;
      storageVersion: number;
      depthModelAvailable: boolean;
    }>;
    saveOpenAiKey: (apiKey: string, password?: string) => Promise<void>;
    unlockOpenAiKey: (password?: string) => Promise<void>;
    removeOpenAiKey: () => Promise<void>;
    acceptModelSetup: () => Promise<void>;
    selectImage: () => Promise<{
      path: string;
      name: string;
      size: number;
      width: number;
      height: number;
      format: "png" | "jpg" | "webp" | "svg";
      suggestedProfile: "logo" | "photo";
      dataUrl: string;
      originalDataUrl?: string;
    } | null>;
    saveProject: (project: unknown) => Promise<string | null>;
    openProject: () => Promise<unknown | null>;
    saveRecovery: (project: unknown) => Promise<void>;
    getRecovery: () => Promise<unknown | null>;
    clearRecovery: () => Promise<void>;
    showDiagnosticLogs: () => Promise<string>;
    createTextImage: (options: {
      text: string;
      fontFamily: string;
      bold: boolean;
      italic: boolean;
      alignment: "left" | "center" | "right";
    }) => Promise<{
      path: string;
      name: string;
      size: number;
      width: number;
      height: number;
      format?: "png" | "jpg" | "webp" | "svg";
      suggestedProfile: "logo";
      dataUrl: string;
      originalDataUrl?: string;
    }>;
    getAi3dModels: () => Promise<Array<{
      id: string;
      name: string;
      textCandidate: boolean;
      inputUsdPerMillion: number | null;
      outputUsdPerMillion: number | null;
      typicalCostEur: number | null;
    }>>;
    getLastAi3dDiagnostic: () => Promise<{
      id: string;
      timestamp: string;
      stage: string;
      model: string;
      elapsedMs: number;
      message: string;
      technicalCause: string;
      logPath: string;
    } | null>;
    cancelAi3d: () => Promise<boolean>;
    getAi3dExample: () => ReturnType<NonNullable<Window["desktop"]>["createAi3d"]>;
    createAi3d: (prompt: string, existingPlan?: {
      title: string; widthMm: number; depthMm: number; heightMm: number;
      primitives: Array<{ type: "box" | "cylinder" | "roof" | "leaf" | "cone" | "ear" | "limb" | "ellipsoid" | "cutBox" | "cutCylinder"; name: string; position: [number, number, number]; size: [number, number, number]; rotation?: [number, number, number] }>;
    }, model?: string) => Promise<{
      stlPath: string;
      geometry: {positions: Float32Array; dimensions: number[]; components: number};
      plan: {
        title: string; widthMm: number; depthMm: number; heightMm: number;
        primitives: Array<{ type: "box" | "cylinder" | "roof" | "leaf" | "cone" | "ear" | "limb" | "ellipsoid" | "cutBox" | "cutCylinder"; name: string; position: [number, number, number]; size: [number, number, number]; rotation?: [number, number, number] }>;
      };
      billing?: {
        model: string;
        inputTokens: number;
        outputTokens: number;
        cachedTokens: number;
        estimatedCostEur: number | null;
      };
    }>;
    onAi3dProgress: (callback: (progress: {
      phase: string;
      progress: number;
      estimatedCostEur: number | null;
      exactTokenUsage: boolean;
      inputTokens: number;
      outputTokens: number;
    }) => void) => () => void;
    createRelief: (jobId: string, imagePath: string, options: {
      sourceName: string;
      widthMm: number;
      coasterHeightMm: number;
      baseMm: number;
      reliefMm: number;
      resolution: number;
      invert: boolean;
      profile: "fast" | "balanced" | "fine" | "photo" | "logo";
      smoothing: number;
      detail: number;
      processingMode: "auto" | "vector" | "wordmark" | "depth" | "height" | "coaster";
      pipelineKind: "auto" | "emblem" | "wordmark" | "text" | "photo" | "lithophane" | "coaster";
      includeBackground: boolean;
      nozzleMm: number; layerHeightMm?: number; cleanColors?: boolean; economy?: boolean;
      minimumFeatureMm: number;
      sourceColors: string[];
      colors: string[];
      colorMapping: number[];
      sideColorIndex: number;
      outputMode: "relief" | "lithophane" | "stamp";
      shape: "source" | "rectangle" | "rounded" | "circle" | "shield" | "hexagon" | "heart";
      borderMm: number;
      borderHeightMm: number;
      holeDiameterMm: number;
      holePosition: "top-left" | "top-center" | "top-right";
      curveAngle: number;
      mirrorX: boolean;
    }) => Promise<{
      stlPath: string;
      threeMfPath: string;
      vertexCount: number;
      triangleCount: number;
      widthMm: number;
      heightMm: number;
      options: {
        sourceName: string;
        widthMm: number; coasterHeightMm: number; baseMm: number; reliefMm: number; resolution: number; invert: boolean;
        profile: "fast" | "balanced" | "fine" | "photo" | "logo"; smoothing: number; detail: number;
        processingMode: "auto" | "vector" | "wordmark" | "depth" | "height" | "coaster";
        pipelineKind: "auto" | "emblem" | "wordmark" | "text" | "photo" | "lithophane" | "coaster";
        includeBackground: boolean;
        nozzleMm: number; layerHeightMm?: number; cleanColors?: boolean; economy?: boolean;
        minimumFeatureMm: number;
        sourceColors: string[];
        colors: string[];
        colorMapping: number[];
        sideColorIndex: number;
        outputMode: "relief" | "lithophane" | "stamp";
        shape: "source" | "rectangle" | "rounded" | "circle" | "shield" | "hexagon" | "heart";
        borderMm: number;
        borderHeightMm: number;
        holeDiameterMm: number;
        holePosition: "top-left" | "top-center" | "top-right";
        curveAngle: number;
        mirrorX: boolean;
      };
      printability: { score: number; status: "ready" | "warning" | "critical"; issues: string[]; estimatedVolumeCm3: number; checks: Array<{ label: string; status: "ok" | "warning" | "error"; detail: string }> };
      geometryValidation: { valid: boolean; errors: string[]; warnings: string[]; stats: { boundaryEdges: number; nonManifoldEdges: number; degenerateTriangles: number; invalidTriangles: number; duplicateTriangles: number; connectedComponents: number } };
      contourQuality: { score: number; shortEdgeRatio: number; sliverTriangleRatio: number; edgeLengthVariation: number };
      fileBytes: { stl: number; threeMf: number };
      sectionMesh?: {positions:number[];indices:number[]};
      facts?: {footprint?: {width:number; depth:number; lift:number}; narrow?:boolean; fractions: number[]; overhang: number; height: number; minZ: number; specks?: number; fine?: number; cleaned?: number};
      slicer: { layerHeightMm: number; layerCount: number; estimatedMinutes: number; filamentMeters: number; materialGrams: number; colorChanges: number };
      heightmapDataUrl: string;
      preview: {
        positions: number[];
        indices: number[];
        colorParts: Array<{ color: string; indices: number[] }>;
      };
      colorRegions: Array<{ sourceColor: string; targetIndex: number; coveragePercent: number }>;
    } | null>;
    cancelRelief: (jobId: string) => Promise<boolean>;
    onReliefProgress: (callback: (jobId: string, progress: {
      phase: string;
      detail: string;
      progress: number;
    }) => void) => () => void;
    saveGeneratedFile: (path: string) => Promise<string | null>;
    showItemInFolder: (path: string) => Promise<void>;
    openExternal: (url: string) => Promise<void>;
  };
}
