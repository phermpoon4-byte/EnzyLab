# EnzyLab

Interactive 3D Virtual Biochemistry & Enzyme Kinetics Lab

## GA₃, cereal α-amylase and malting

The default assay is starch–iodine at 580 nm and pH 5.3 with 20 mM CaCl₂.
Blue starch–iodine absorbance falls as starch is hydrolyzed. Switch to DNS
at 540 nm to measure increasing reducing sugars or select General Enzyme
Assay at 405 nm to reproduce the original kinetics lab.

The GA₃ dose menu sets spray concentration during malting. The water bath
controls assay temperature. The β-amylase switch models a separate
pretreatment. It assumes perfect removal of β activity, not a guarantee of
experimental specificity. Compare against the matched T0 control for
the increment above basal α-amylase.

Open **Protocol → GA₃ casting spray** to size stocks and five spray batches.
The spray replicates apply to grain batches and are independent of the
pipette protocol's technical replicates. The GA₃ growth card in Data Analysis
uses simulated seedling lengths, independent of the notebook observations.

## โครงงานมอลต์ธัญพืช

เลือกวิธีแป้ง–ไอโอดีนที่ 580 nm เพื่อวัดแป้งคงเหลือ หรือวิธี DNS ที่ 540 nm เพื่อวัดน้ำตาลรีดิวซ์ เมื่อปิดการยับยั้งบีตาอะไมเลส สัญญาณจะรวมผลจากเอนไซม์ทั้งสองชนิด เปรียบเทียบกับกลุ่ม T0 ที่มีเอทานอลเท่ากันเพื่อประเมินผลที่เพิ่มขึ้นจาก GA₃

เลือก **ชุดทดลอง → คำนวณสเปรย์ GA₃** เพื่อกำหนดมวลเมล็ด จำนวนซ้ำ และความบริสุทธิ์ของผง ตัวเลขแสดงปริมาตรรวมสำหรับแต่ละกลุ่ม แยกจากจำนวนซ้ำของหลอดวิเคราะห์ เลือก **วิเคราะห์ข้อมูล → การเติบโตแบบโลจิสติกกับ GA₃** เพื่อดูกราฟจำลอง

ใช้ Node.js 22.12 ขึ้นไป ติดตั้งด้วย `npm ci` แล้วรัน `npm run dev` เปิด URL ที่ Vite แสดง
เลือกภาษาไทยหรืออังกฤษที่เมนูรูปโลกในแถบด้านบน

## วิธีทดลอง

1. เมื่อเปิดครั้งแรก ห้องแล็บแสดงตัวอย่างที่บ่มแล้ว 30 วินาที กด Run Experiment เพื่อเริ่มตัวอย่างใหม่จาก 0 วินาที กด Pause เพื่ออ่านค่าหรือ Resume เพื่อทำต่อ
2. เปลี่ยนชนิดตัวยับยั้ง ความเข้มข้นซับสเตรตหรือเอนไซม์เพื่อเตรียมตัวอย่างใหม่ ค่าอุณหภูมิและ pH มีผลต่ออัตราขณะนั้นและการบ่มต่อจากนั้น การลดอุณหภูมิไม่คืนสภาพเอนไซม์ที่เสียไป
3. หมุนฉากด้วยการลาก ซูมด้วยล้อเมาส์หรือจีบนิ้ว แตะอ่างน้ำ หลอดทดลอง เครื่อง UV–Vis หรือคิวเวตต์เพื่อดูรายละเอียด กด Molecular View เพื่อดูภาพประกอบการชนของอนุภาค เครื่องที่ไม่มี WebGL 2 จะแสดงภาพนิ่งพร้อมค่าปัจจุบันแทน
4. แตะการ์ด Spectrophotometer เพื่อตั้งค่าแบลงก์ สีพื้น ความยาวคลื่น สัญญาณรบกวนและการเลื่อนเส้นฐาน กด Record Data เพื่อเก็บค่าขณะนั้น
5. เปิด Protocol เพื่อเลือกชุดควบคุม ชุดเจือจาง จำนวนซ้ำ และเวลาบ่ม Run protocol คำนวณผล ณ เวลาที่เลือกทันที แต่ละหลอดเริ่มจากตัวอย่างใหม่ เปิด Lab noise และเลือกทำซ้ำอย่างน้อย 2 ครั้งเพื่อดูตัวอย่าง ANOVA ที่มีความแปรปรวนภายในกลุ่ม
6. Data Analysis แสดงสมการและกราฟมาตรฐานของผลิตภัณฑ์จำลอง ส่วน Notebook เก็บข้อมูลดิบและผลสถิติรายชุด ส่งออกเป็น CSV หรือ JSON ก่อนล้างข้อมูลเบราว์เซอร์ ข้อมูลจัดเก็บในเครื่องและไม่ซิงก์ข้ามอุปกรณ์

## Build and verify

- `npm run typecheck` checks strict TypeScript.
- `npm test` runs the numeric and protocol tests.
- `npm run build` creates static files in `dist/`. Serve them at the site root or a project subpath ending with a slash over HTTP(S). Use `npm run preview` for local inspection.
- `npm run e2e` tests that build using Playwright and a local preview on port 4173. The runner uses /usr/bin/chromium if available. Otherwise install the Playwright browser with `npx playwright install chromium`.

See [ARCHITECTURE.md](ARCHITECTURE.md) for equations, units and assumptions. Optical readings follow the ideal Beer–Lambert law without an upper detector saturation cutoff. The cereal induction, native background, optical coefficients and growth rates are teaching assumptions and require calibration against measurements. The molecular animation illustrates encounters qualitatively. All numerical results come from the biochemical model.

## GitHub Pages

The build uses relative asset URLs to support the repository subpath `/EnzyLab/`.
The source belongs on `main`. For branch-based hosting, publish the contents of
`dist/` and an empty `.nojekyll` file at the root of `gh-pages`.
In **Settings → Pages**, select **Deploy from a branch → gh-pages → / (root)**.
Rebuild and update the publishing branch after changes to the app.
