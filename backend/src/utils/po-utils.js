const pdf = require('pdfkit');
const nodemailer = require('nodemailer');
const fs = require('fs');

/**
 * PO EXPORT & COMMUNICATION UTILS
 */

exports.generatePOPDF = (po, supplier, product) => {
  const doc = new pdf();
  const filePath = `./temp/PO-${po.po_number}.pdf`;

  if (!fs.existsSync('./temp')) fs.mkdirSync('./temp');
  
  doc.pipe(fs.createWriteStream(filePath));

  doc.fontSize(25).text('PURCHASE ORDER', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`PO Number: ${po.po_number}`);
  doc.text(`Date: ${new Date().toLocaleDateString()}`);
  doc.moveDown();
  doc.text(`Supplier: ${supplier.name}`);
  doc.text(`Contact: ${supplier.contact.name} (${supplier.contact.email})`);
  doc.moveDown();
  doc.text('----------------------------------------------------');
  doc.text(`Item: ${product.name} (SKU: ${product.sku})`);
  doc.text(`Quantity: ${po.items[0].quantity} piece(s)`);
  doc.text(`Unit cost: ₹${product.cost_price}`);
  doc.text(`Total amount: ₹${po.total_amount}`);
  doc.text('----------------------------------------------------');
  doc.moveDown();
  doc.text('Authorized by StockSense Autonomous Procurement System');

  doc.end();
  return filePath;
};

exports.sendPOEmail = async (supplier, poFilePath) => {
  // Use generic ethereal or real SMTP from .env
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  const mailOptions = {
    from: `"StockSense Procure" <${process.env.EMAIL_USER}>`,
    to: supplier.contact.email,
    subject: `New Purchase Order: ${poFilePath.split('-')[1]}`,
    text: `Hello ${supplier.contact.name},\n\nPlease find the attached purchase order for our latest requirement.\n\nBest regards,\nStockSense Team`,
    attachments: [{ filename: poFilePath, path: poFilePath }]
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ' + info.response);
    return true;
  } catch (err) {
    console.error('Email error:', err.message);
    return false;
  }
};
