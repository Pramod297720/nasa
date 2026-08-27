import React, { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Loader2, 
  Printer, 
  Download, 
  X, 
  Mail, 
  Phone, 
  MapPin, 
  FileText
} from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toast } from "react-toastify";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import orderService from "@/services/orderService";

const PrintInvoiceModal = ({ isOpen, onClose, orderId }) => {
  const invoiceRef = useRef(null);

  const { data: orderData, isLoading, isError } = useQuery({
    queryKey: ["order-invoice", orderId],
    queryFn: () => orderService.getOrderById(orderId),
    enabled: !!orderId && isOpen,
    select: (res) => res?.data,
  });

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;
    
    const loadingToast = toast.loading("Generating PDF...");

    try {
      const element = invoiceRef.current;
      
      // Ensure images are loaded before capture
      const images = element.getElementsByTagName('img');
      await Promise.all(Array.from(images).map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }));

      const canvas = await html2canvas(element, {
        scale: 3, // Higher scale for better quality
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
      });
      
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth - 20; // 10mm margin on each side
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      pdf.save(`Invoice-${orderData?.orderId || orderId}.pdf`);
      
      toast.update(loadingToast, { 
        render: "PDF downloaded successfully!", 
        type: "success", 
        isLoading: false, 
        autoClose: 3000 
      });
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.update(loadingToast, { 
        render: "Failed to generate PDF. Please try the Print button.", 
        type: "error", 
        isLoading: false, 
        autoClose: 3000 
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
    }).format(amount || 0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-none sm:rounded-xl">
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #printable-invoice, #printable-invoice * {
              visibility: visible;
            }
            #printable-invoice {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 0;
              margin: 0;
            }
            .print\\:hidden {
              display: none !important;
            }
          }
        `}</style>
        <DialogHeader className="p-6 bg-gray-50 border-b sticky top-0 z-10 flex flex-row items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-600" />
            <DialogTitle className="text-xl">Invoice Viewer</DialogTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="border-gray-200 text-gray-700 hover:bg-gray-100"
              onClick={handlePrint}
              disabled={true}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print (A4)
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              className="bg-teal-600 hover:bg-teal-700"
              onClick={handleDownloadPDF}
              disabled={true}
            >
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="p-8 bg-white min-h-[500px]">
          {isLoading || (!orderData && !isError) ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-teal-500 mb-2" />
              <p className="text-gray-500">Preparing invoice...</p>
            </div>
          ) : isError ? (
            <div className="text-center py-20 text-red-500">
              <p>Failed to load order data for invoice.</p>
            </div>
          ) : orderData ? (
            <div ref={invoiceRef} id="printable-invoice" className="bg-white p-4 mx-auto max-w-[800px]">
              {/* Invoice Header */}
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h1 className="text-3xl font-bold bg-teal-600 text-white px-4 py-1 inline-block mb-4">
                    INVOICE
                  </h1>
                  <p className="text-sm text-gray-500">Order ID: <span className="font-mono font-bold text-gray-900">{orderData?.orderId}</span></p>
                  <p className="text-sm text-gray-500">Date: <span className="font-bold text-gray-900">{formatDate(orderData?.placedAt)}</span></p>
                </div>
                <div className="text-right">
                  <h2 className="text-xl font-bold text-teal-600">Nasa E-Commerse</h2>
                  <p className="text-sm text-gray-500">Vendor: {orderData?.vendor?.name}</p>
                  <p className="text-sm text-gray-500">{orderData?.vendor?.email}</p>
                  <p className="text-sm text-gray-500">{orderData?.vendor?.phone}</p>
                </div>
              </div>

              {/* Billing Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 bg-gray-50 p-4 rounded-lg">
                <div className="min-w-0">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2 underline decoration-teal-500 underline-offset-4">
                    BILL TO
                  </h3>
                  <div className="space-y-1">
                    <p className="font-bold text-gray-900 text-base truncate">{orderData?.customer?.name}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{orderData?.customer?.email !== "N/A" ? orderData?.customer?.email : "No Email"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span>{orderData?.customer?.phone}</span>
                    </div>
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2 underline decoration-teal-500 underline-offset-4">
                    SHIPPING ADDRESS
                  </h3>
                  <div className="space-y-1">
                    <div className="flex items-start gap-2 text-xs text-gray-600">
                      <MapPin className="w-3 h-3 mt-0.5 text-teal-500 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 break-words">{orderData?.customer?.shippingAddress?.area}, {orderData?.customer?.shippingAddress?.landmark}</p>
                        <p className="truncate">{orderData?.customer?.shippingAddress?.municipality}</p>
                        <p className="truncate">{orderData?.customer?.shippingAddress?.district}, {orderData?.customer?.shippingAddress?.province}</p>
                        <p>Postal Code: {orderData?.customer?.shippingAddress?.postalCode}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="mb-8 border rounded-lg overflow-x-auto">
                <Table className="min-w-[600px] md:min-w-full table-fixed">
                  <TableHeader className="bg-gray-100">
                    <TableRow>
                      <TableHead className="w-8 font-bold text-gray-900">#</TableHead>
                      <TableHead className="font-bold text-gray-900">ITEM DESCRIPTION</TableHead>
                      <TableHead className="w-16 font-bold text-gray-900 text-center">QTY</TableHead>
                      <TableHead className="w-24 font-bold text-gray-900 text-right">PRICE</TableHead>
                      <TableHead className="w-24 font-bold text-gray-900 text-right">TOTAL</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orderData?.items?.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-center">{index + 1}</TableCell>
                        <TableCell>
                          <p className="font-medium text-sm break-words line-clamp-2">{item.name}</p>
                          <p className="text-[10px] text-gray-500 font-mono break-all line-clamp-1">SKU: {item.sku}</p>
                        </TableCell>
                        <TableCell className="text-center font-medium text-sm">{item.quantity}</TableCell>
                        <TableCell className="text-right text-sm">{formatCurrency(item.price)}</TableCell>
                        <TableCell className="text-right font-bold text-sm">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Totals & Payment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="bg-teal-50 p-4 rounded-lg">
                    <h3 className="text-sm font-bold text-teal-800 mb-2 uppercase tracking-tight">Payment Info</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-gray-500">Method:</span>
                      <span className="font-medium capitalize">{orderData.payment?.method?.replace("_", " ")}</span>
                      <span className="text-gray-500">Status:</span>
                      <Badge className="w-fit bg-teal-100 text-teal-700 hover:bg-teal-100 border-none capitalize">
                        {orderData.payment?.status}
                      </Badge>
                      {orderData.payment?.txnId !== "N/A" && (
                        <>
                          <span className="text-gray-500">Txn ID:</span>
                          <span className="font-mono text-xs overflow-hidden text-ellipsis">{orderData.payment?.txnId}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 border-t pt-4">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(orderData.pricing?.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Shipping Charges</span>
                    <span>{formatCurrency(orderData.pricing?.shipping)}</span>
                  </div>
                  {orderData.pricing?.discount > 0 && (
                    <div className="flex justify-between text-sm text-red-500">
                      <span>Discount</span>
                      <span>-{formatCurrency(orderData.pricing?.discount)}</span>
                    </div>
                  )}
                  <Separator className="my-2" />
                  <div className="flex justify-between text-lg font-bold text-teal-700 bg-teal-50 p-2 rounded">
                    <span>Grand Total</span>
                    <span>{formatCurrency(orderData.pricing?.total)}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-16 pt-8 border-t text-center text-xs text-gray-400">
                <p className="mb-1 font-bold">Thank you for your business!</p>
                <p>This is a computer generated invoice and does not require a physical signature.</p>
                <p className="mt-2 font-mono">Invoice Date: {new Date().toLocaleString()}</p>
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PrintInvoiceModal;
