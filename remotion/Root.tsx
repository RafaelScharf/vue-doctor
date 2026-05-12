import { Composition } from "remotion";

import { VueDoctorDemo } from "./VueDoctorDemo";
import { demoData } from "./demo-data.generated";

export const RemotionRoot = () => (
  <Composition
    id="VueDoctorDemo"
    component={VueDoctorDemo}
    durationInFrames={1800}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ data: demoData }}
  />
);
