const fs = require('fs');
let file = 'src/services/bookingService.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/const \{ DriverService \} = await import\('\.\/driverService'\);/g, "");
content = content.replace(/const \{ CustomerService \} = await import\('\.\/customerService'\);/g, "");

fs.writeFileSync(file, content);
console.log('Fixed ALL dynamic imports in bookingService.ts');
