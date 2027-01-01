import { describe, expect, it } from "vitest";
import { buildCadPlanningRequest, buildCadModel, exampleHouse, validateCadPlan } from "./cad";

describe("OpenAI CAD generator", () => {
  it("creates a binary STL from boxes, cylinders and roofs", async () => {
    const plan = validateCadPlan({
      title: "Haus", widthMm: 80, depthMm: 60, heightMm: 70,
      primitives: [
        { type: "box", name: "Hauskörper", position: [0, 0, 0], size: [80, 60, 45] },
        { type: "roof", name: "Dach", position: [0, 0, 45], size: [80, 60, 25] },
        { type: "cylinder", name: "Schornstein", position: [12, 10, 55], size: [8, 8, 20] }
      ]
    });
    const { stl } = await buildCadModel(plan);
    expect(stl.readUInt32LE(80)).toBeGreaterThan(100);
    expect(stl.length).toBe(84 + stl.readUInt32LE(80) * 50);
  });

  it("fuses the example house including its four recessed window frames", async () => {
    const house = exampleHouse();
    expect(house.primitives.filter(p=>p.name==="Rahmen")).toHaveLength(4);
    const model = await buildCadModel(house);
    expect(model.components).toBe(1);
    expect(model.dimensions).toEqual([80,60,65]);
  });

  it("rejects unsafe or overly thin plans", () => {
    expect(() => validateCadPlan({
      title: "Fehler", widthMm: 20, depthMm: 20, heightMm: 20,
      primitives: [{ type: "box", name: "dünn", position: [0, 0, 0], size: [1, 10, 10] }]
    })).toThrow("1,2 mm");
    expect(() => validateCadPlan({
      title: "Fehler", widthMm: Number.NaN, depthMm: 20, heightMm: 20,
      primitives: [{ type: "box", name: "Körper", position: [0, 0, 0], size: [10, 10, 10] }]
    })).toThrow("Gesamtmaße");
  });

  it("includes the validated existing plan in a follow-up request", () => {
    const plan = validateCadPlan({
      title: "Haus", widthMm: 80, depthMm: 60, heightMm: 70,
      primitives: [{ type: "box", name: "Hauskörper", position: [0, 0, 0], size: [80, 60, 45] }]
    });
    const request = buildCadPlanningRequest("Füge unten links und rechts zwei Haustüren hinzu.", plan);
    expect(request).toContain("complete replacement plan");
    expect(request).toContain("Hauskörper");
    expect(request).toContain("zwei Haustüren");
  });

  it("creates curved printable leaf solids instead of rectangular foliage", async () => {
    const plan = validateCadPlan({
      title: "Palme", widthMm: 100, depthMm: 70, heightMm: 140,
      primitives: [
        { type: "cylinder", name: "Stamm", position: [50, 35, 0], size: [8, 8, 100], rotation: [0, 0, 0] },
        { type: "leaf", name: "Geschwungenes Blatt", position: [50, 35, 96], size: [42, 15, 2], rotation: [0, -8, 25] }
      ]
    });
    const { stl } = await buildCadModel(plan);
    expect(stl.readUInt32LE(80)).toBeGreaterThan(250);
    const request = buildCadPlanningRequest("Erstelle eine Palme mit geschwungenen Blättern.");
    expect(request).toContain("NEVER approximate requested curved or detailed leaves with boxes");
    expect(request).toContain("leaf primitives");
  });
  it("uses the same rotated, drilled solid for STL and preview", async () => {
    const plan = validateCadPlan({
      title: "Platte", widthMm: 20, depthMm: 40, heightMm: 5,
      primitives: [
        { type:"box", name:"Links", position:[0,-8,0], size:[24,20,5], rotation:[0,0,90] },
        { type:"box", name:"Rechts", position:[0,8,0], size:[24,20,5], rotation:[0,0,90] },
        { type:"cutCylinder", name:"Bohrung", position:[0,0,-1], size:[8,8,7] }
      ]
    });
    const {stl,dimensions,components,positions} = await buildCadModel(plan);
    expect(dimensions).toEqual([20,40,5]);
    expect(components).toBe(1);
    expect(stl.readUInt32LE(80)*9).toBe(positions.length);
    let volume=0;
    for(let i=0;i<positions.length;i+=9) {
      const [a,b,c,d,e,f,g,h,j]=positions.slice(i,i+9);
      volume+=(a*(e*j-f*h)-b*(d*j-f*g)+c*(d*h-e*g))/6;
      for(let k=0;k<9;k++) expect(stl.readFloatLE(96+i/9*50+k*4)).toBe(positions[i+k]);
    }
    expect(volume).toBeCloseTo(4000-5*32*16*Math.sin(Math.PI/32),2);
  });

  it("measures tapered, rounded and detached parts", async () => {
    const model = await buildCadModel(validateCadPlan({
      title:"Formen",widthMm:40,depthMm:10,heightMm:20,
      primitives:[
        {type:"cone",name:"Kegel",position:[0,0,0],size:[10,10,20]},
        {type:"ellipsoid",name:"Oval",position:[25,0,0],size:[20,10,15]}
      ]
    }));
    expect(model.dimensions).toEqual([40,10,20]);
    expect(model.components).toBe(2);
  });
  it("joins recessed ears and a tapered neck to the head", async () => {
    const model = await buildCadModel(validateCadPlan({
      title:"Katze",widthMm:40,depthMm:30,heightMm:55,
      primitives:[
        {type:"limb",name:"Hals",position:[0,0,0],size:[21,20,28]},
        {type:"ellipsoid",name:"Kopf",position:[0,0,15],size:[36,30,30]},
        {type:"ear",name:"Links",position:[-10,0,33],size:[15,9,21],rotation:[0,-12,0]},
        {type:"ear",name:"Rechts",position:[10,0,33],size:[15,9,21],rotation:[0,12,0]}
      ]
    }));
    expect(model.components).toBe(1);
    expect(model.dimensions[2]).toBeGreaterThan(52);
    expect(buildCadPlanningRequest("Eine Katze")).toContain("Use ear");
  });
});
