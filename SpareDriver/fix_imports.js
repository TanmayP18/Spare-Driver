const fs = require('fs');

const f1 = 'src/screens/customer/BookingDetails.tsx';
let c1 = fs.readFileSync(f1, 'utf8');
c1 = c1.replace("const { DriverService } = await import('../../services/driverService');", "");
c1 = "import { DriverService } from '../../services/driverService';\n" + c1;
fs.writeFileSync(f1, c1);

const f2 = 'src/screens/driver/DriverBookingDetails.tsx';
let c2 = fs.readFileSync(f2, 'utf8');
c2 = c2.replace("const { CustomerService } = await import('../../services/customerService');", "");
c2 = "import { CustomerService } from '../../services/customerService';\n" + c2;
fs.writeFileSync(f2, c2);

console.log("Success");
