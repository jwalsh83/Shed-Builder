
import React from 'react';

export const FrameIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <line x1="22" y1="22" x2="2" y2="22"></line>
        <path d="M2 22V7l4-4 4 4v15"></path>
        <path d="M10 22V7l4-4 4 4v15"></path>
        <line x1="10" y1="12" x2="18" y2="12"></line>
        <line x1="2" y1="7" x2="22" y2="7"></line>
    </svg>
);