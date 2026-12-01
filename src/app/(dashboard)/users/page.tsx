'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Users } from 'lucide-react';

export default function UsersPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Users
          </h1>
          <p className="text-gray-500 mt-1">Manage system access and roles</p>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-32 text-center">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">User Management</h3>
          <p className="text-gray-500 max-w-md">
            This module is scheduled for Phase 2 development. You will be able to manage HOD, Faculty, and Admin roles here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
