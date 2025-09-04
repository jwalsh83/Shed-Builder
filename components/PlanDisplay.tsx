



import React, { useState } from 'react';
import { ShedPlan } from '../types';
import { WrenchIcon } from './icons/WrenchIcon';
import { ListIcon } from './icons/ListIcon';
import { RulerIcon } from './icons/RulerIcon';
import { AlertTriangleIcon } from './icons/AlertTriangleIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { FrameIcon } from './icons/FrameIcon';
import * as docx from 'docx';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';

interface PlanDisplayProps {
  plan: ShedPlan | null;
  isLoading: boolean;
  error: string | null;
}

type Tab = 'plan' | 'materials' | 'schematic';

const SkeletonLoader = () => (
  <div className="animate-pulse space-y-6">
    <div className="h-8 bg-slate-200 rounded w-1/4"></div>
    <div className="space-y-3">
      <div className="h-4 bg-slate-200 rounded w-full"></div>
      <div className="h-4 bg-slate-200 rounded w-5/6"></div>
      <div className="h-4 bg-slate-200 rounded w-3/4"></div>
    </div>
    <div className="h-6 bg-slate-200 rounded w-1/3 mt-6"></div>
    <div className="aspect-[4/3] bg-slate-200 rounded-lg w-full"></div>
  </div>
);

const EmptyState = () => (
    <div className="text-center py-20 px-6 bg-white rounded-xl shadow-md">
        <div className="bg-blue-100 rounded-full h-20 w-20 mx-auto flex items-center justify-center">
            <RulerIcon className="h-10 w-10 text-blue-600" />
        </div>
        <h3 className="mt-4 text-xl font-semibold text-slate-800">Your Custom Shed Plan Awaits</h3>
        <p className="mt-2 text-slate-500">Configure your shed's specifications on the left and click "Generate Plan" to see your build guide here.</p>
    </div>
);


const TabButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
    <button
        onClick={onClick}
        className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            active ? 'bg-blue-600 text-white shadow' : 'text-slate-600 hover:bg-slate-200'
        }`}
    >
        {icon}
        <span>{label}</span>
    </button>
);


export const PlanDisplay: React.FC<PlanDisplayProps> = ({ plan, isLoading, error }) => {
  const [activeTab, setActiveTab] = useState<Tab>('plan');

  const handleDownloadPlan = () => {
    if (!plan) return;

    const doc = new docx.Document({
        numbering: {
            config: [
                {
                    reference: "building-plan-numbering",
                    levels: [
                        {
                            level: 0,
                            format: docx.LevelFormat.DECIMAL,
                            text: "%1.",
                            style: {
                                paragraph: {
                                    indent: { left: 720, hanging: 360 },
                                },
                            },
                        },
                    ],
                },
            ],
        },
        sections: [{
            children: plan.buildingSteps.map(step => {
                const cleanedStep = step.replace(/^\d+\.\s*/, '');
                const parts = cleanedStep.split(/:(.*)/s);
                
                const textRuns = [];
                if (parts.length > 1 && parts[0].trim()) {
                    textRuns.push(new docx.TextRun({ text: `${parts[0].trim()}:`, bold: true }));
                    textRuns.push(new docx.TextRun({ text: ` ${parts[1].trim()}` }));
                } else {
                    textRuns.push(new docx.TextRun(cleanedStep));
                }
                
                return new docx.Paragraph({
                    children: textRuns,
                    numbering: {
                        reference: "building-plan-numbering",
                        level: 0,
                    },
                    spacing: { after: 200 },
                });
            }),
        }],
    });

    docx.Packer.toBlob(doc).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'shed-building-plan.docx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }).catch(err => {
        console.error("Failed to generate .docx file:", err);
    });
  };

  const handleDownloadMaterials = () => {
    if (!plan) return;

    const header = ['Item', 'Quantity', 'Notes'];
    const rows = plan.materialsList.map(m => [m.item, m.quantity, m.notes]);
    const data = [header, ...rows];
    
    const worksheet = XLSX.utils.aoa_to_sheet(data);

    // Define styles
    const headerStyle = {
      font: { bold: true, color: { rgb: "FFFFFFFF" } },
      fill: { fgColor: { rgb: "FF1E293B" } }, // Slate 800
    };
    const alternatingRowStyle = {
      fill: { fgColor: { rgb: "FFF1F5F9" } }, // Slate 100
    };
    
    // Calculate column widths to auto-fit content
    const colWidths = data[0].map((_, i) => ({
      wch: data.reduce((w, r) => Math.max(w, r[i] ? String(r[i]).length : 0), 10) + 2,
    }));
    worksheet['!cols'] = colWidths;

    // Apply styles to cells
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = worksheet[cellAddress];
        if (!cell) continue;

        if (R === 0) { // Header row
          cell.s = headerStyle;
        } else if (R % 2 !== 0) { // Apply banding to odd data rows (e.g. 2nd, 4th, 6th row in Excel)
          cell.s = alternatingRowStyle;
        }
      }
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Materials List');
    XLSX.writeFile(workbook, 'shed-materials-list.xlsx');
  };

  const handleDownloadSchematic = () => {
    if (!plan?.framingSchematics) return;

    const doc = new jsPDF({
        orientation: 'l',
        unit: 'pt',
        format: 'letter'
    });

    const diagrams = [
        { title: '3D Framing Summary', image: plan.framingSchematics.summary },
        { title: 'Front Wall Elevation', image: plan.framingSchematics.frontWall },
        { title: 'Back Wall Elevation', image: plan.framingSchematics.backWall },
        { title: 'Left Wall Elevation', image: plan.framingSchematics.leftWall },
        { title: 'Right Wall Elevation', image: plan.framingSchematics.rightWall },
        { title: 'Floor Framing Plan', image: plan.framingSchematics.floor },
        { title: 'Roof Framing Plan', image: plan.framingSchematics.roof },
    ];

    const margin = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - margin * 2;
    const contentHeight = pageHeight - (margin * 2) - 20; // Extra space for title

    diagrams.forEach((diagram, index) => {
        if (index > 0) {
            doc.addPage();
        }
        doc.setFontSize(16);
        doc.text(diagram.title, pageWidth / 2, margin, { align: 'center' });
        
        const imageData = `data:image/png;base64,${diagram.image}`;
        
        try {
            doc.addImage(imageData, 'PNG', margin, margin + 20, contentWidth, contentHeight, undefined, 'FAST');
        } catch (e) {
            console.error(`Failed to add image for ${diagram.title}:`, e);
            doc.text("Error: Image could not be loaded.", margin, margin + 40);
        }
    });

    doc.save('shed-framing-schematics.pdf');
  };

  const renderFormattedStep = (stepText: string) => {
    const cleanedStep = stepText.replace(/^\d+\.\s*/, '');
    const parts = cleanedStep.split(/:(.*)/s);
    if (parts.length > 1 && parts[0].trim()) {
        return (
            <>
                <strong className="font-semibold">{parts[0].trim()}:</strong>
                <span> {parts[1].trim()}</span>
            </>
        );
    }
    return cleanedStep;
  };

  if (isLoading) {
    return <div className="bg-white p-8 rounded-xl shadow-md"><SkeletonLoader /></div>;
  }

  if (error) {
    return (
        <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded-xl shadow-md text-red-800 flex items-start space-x-4">
            <AlertTriangleIcon className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
            <div>
                <h3 className="font-bold">Generation Failed</h3>
                <p>{error}</p>
            </div>
        </div>
    );
  }

  if (!plan) {
    return <EmptyState />;
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Your Generated Building Plan</h2>
        </div>
        <nav className="mt-4 flex space-x-2 bg-slate-100 p-1 rounded-lg w-full sm:w-auto overflow-x-auto">
            <TabButton active={activeTab === 'plan'} onClick={() => setActiveTab('plan')} icon={<WrenchIcon className="h-5 w-5"/>} label="Building Plan" />
            <TabButton active={activeTab === 'materials'} onClick={() => setActiveTab('materials')} icon={<ListIcon className="h-5 w-5"/>} label="Materials List" />
            <TabButton active={activeTab === 'schematic'} onClick={() => setActiveTab('schematic')} icon={<FrameIcon className="h-5 w-5"/>} label="Framing Schematic" />
        </nav>
      </div>
      
      <div className="p-6">
        {activeTab === 'plan' && (
          <div className="prose prose-slate max-w-none">
            <ol className="list-decimal space-y-4 pl-5">
              {plan.buildingSteps.map((step, index) => (
                <li key={index} className="pl-2">{renderFormattedStep(step)}</li>
              ))}
            </ol>
             <div className="mt-8 pt-6 border-t border-slate-200">
                <button
                    onClick={handleDownloadPlan}
                    className="inline-flex items-center justify-center space-x-2 bg-white text-slate-700 font-medium py-2 px-4 border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                    <DownloadIcon className="h-5 w-5" />
                    <span>Download Plan (.docx)</span>
                </button>
            </div>
          </div>
        )}

        {activeTab === 'materials' && (
          <div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Item</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Quantity</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {plan.materialsList.map((material, index) => (
                      <tr key={index} className="hover:bg-slate-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{material.item}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{material.quantity}</td>
                        <td className="px-6 py-4 whitespace-normal text-sm text-slate-500">{material.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-200">
                <button
                    onClick={handleDownloadMaterials}
                    className="inline-flex items-center justify-center space-x-2 bg-white text-slate-700 font-medium py-2 px-4 border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                    <DownloadIcon className="h-5 w-5" />
                    <span>Download Materials (.xlsx)</span>
                </button>
            </div>
          </div>
        )}

        {activeTab === 'schematic' && (
          <div>
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                <img 
                    src={`data:image/png;base64,${plan.framingSchematics.summary}`} 
                    alt="Shed Framing Schematic Summary"
                    className="w-full h-auto object-contain"
                />
            </div>
            <div className="mt-8 pt-6 border-t border-slate-200">
                <button
                    onClick={handleDownloadSchematic}
                    className="inline-flex items-center justify-center space-x-2 bg-white text-slate-700 font-medium py-2 px-4 border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                    <DownloadIcon className="h-5 w-5" />
                    <span>Download Full Schematic (.pdf)</span>
                </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};