import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("DrugTraceabilityModule", (m) => {

  const drugTraceability = m.contract("DrugTraceability");

  return { drugTraceability };

});