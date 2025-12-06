import React from 'react';

const Shimmering: React.FC<{ classConfig: string }> = ({ classConfig }) => {
    return (
        <div className={`bg-gray-300 rounded animate-pulse ${classConfig}`}></div>
    );
};

export default Shimmering;