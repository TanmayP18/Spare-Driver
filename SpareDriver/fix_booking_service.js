const fs = require('fs');
let file = 'src/services/bookingService.ts';
let content = fs.readFileSync(file, 'utf8');

// Replace dynamic DriverService import
content = content.replace("const { DriverService } = await import('./driverService');", "");
if (!content.includes('import { DriverService }')) {
    content = "import { DriverService } from './driverService';\n" + content;
}

// Check for CustomerService dynamic import
content = content.replace("const { CustomerService } = await import('./customerService');", "");
if (!content.includes('import { CustomerService }')) {
    content = "import { CustomerService } from './customerService';\n" + content;
}

fs.writeFileSync(file, content);
console.log('Fixed dynamic imports in bookingService.ts');
