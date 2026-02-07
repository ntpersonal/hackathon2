import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Pagination from '@mui/material/Pagination';
import FormControl from '@mui/material/FormControl';
import TableContainer from '@mui/material/TableContainer';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'draft';

type Invoice = {
  id: string;
  client: string;
  email: string;
  date: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
};

const initialInvoices: Invoice[] = [
  {
    id: 'INV-001',
    client: 'John Smith',
    email: 'john.smith@example.com',
    date: '2026-02-01',
    dueDate: '2026-02-15',
    amount: 2500.0,
    status: 'paid',
  },
  {
    id: 'INV-002',
    client: 'Sarah Johnson',
    email: 'sarah.j@example.com',
    date: '2026-02-03',
    dueDate: '2026-02-17',
    amount: 1850.0,
    status: 'pending',
  },
  {
    id: 'INV-003',
    client: 'Tech Corp Inc',
    email: 'billing@techcorp.com',
    date: '2026-01-28',
    dueDate: '2026-02-11',
    amount: 5200.0,
    status: 'overdue',
  },
  {
    id: 'INV-004',
    client: 'Marketing Agency',
    email: 'accounts@marketing.com',
    date: '2026-02-05',
    dueDate: '2026-02-19',
    amount: 3100.0,
    status: 'paid',
  },
  {
    id: 'INV-005',
    client: 'David Chen',
    email: 'david.chen@example.com',
    date: '2026-02-06',
    dueDate: '2026-02-20',
    amount: 1200.0,
    status: 'draft',
  },
  {
    id: 'INV-006',
    client: 'Emily Davis',
    email: 'emily.d@example.com',
    date: '2026-02-04',
    dueDate: '2026-02-18',
    amount: 4500.0,
    status: 'pending',
  },
  {
    id: 'INV-007',
    client: 'Global Solutions',
    email: 'finance@global.com',
    date: '2026-01-30',
    dueDate: '2026-02-13',
    amount: 6800.0,
    status: 'paid',
  },
  {
    id: 'INV-008',
    client: 'Michael Brown',
    email: 'michael.b@example.com',
    date: '2026-02-02',
    dueDate: '2026-02-16',
    amount: 2200.0,
    status: 'pending',
  },
];

// ----------------------------------------------------------------------

export default function InvoiceListsPage() {
  const [invoices] = useState<Invoice[]>(initialInvoices);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatAmount = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);

  const getStatusColor = (
    status: InvoiceStatus
  ): 'success' | 'warning' | 'error' | 'default' => {
    const colors = {
      paid: 'success' as const,
      pending: 'warning' as const,
      overdue: 'error' as const,
      draft: 'default' as const,
    };
    return colors[status];
  };

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesStatus = filterStatus === 'all' || invoice.status === filterStatus;
    const matchesSearch =
      invoice.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesDateRange = true;
    if (startDate || endDate) {
      const invoiceDate = new Date(invoice.date);
      if (startDate) {
        matchesDateRange = matchesDateRange && invoiceDate >= new Date(startDate);
      }
      if (endDate) {
        matchesDateRange = matchesDateRange && invoiceDate <= new Date(endDate);
      }
    }
    
    return matchesStatus && matchesSearch && matchesDateRange;
  });

  const totalAmount = filteredInvoices.reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <Container maxWidth={false}>
      <Stack spacing={3} sx={{ py: 3 }}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
        >
          <Box>
            <Typography variant="h4" gutterBottom>
              Invoice Lists
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {filteredInvoices.length} invoices • Total: {formatAmount(totalAmount)}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button variant="outlined">Export</Button>
            <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />}>
              New Invoice
            </Button>
          </Stack>
        </Stack>

        {/* Filters */}
        <Card sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <Iconify icon="eva:search-fill" sx={{ mr: 1, color: 'text.disabled' }} />,
              }}
            />

            <FormControl sx={{ minWidth: 200 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="paid">Paid</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="overdue">Overdue</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
              </Select>
            </FormControl>

            <TextField
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              sx={{ minWidth: 180 }}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              sx={{ minWidth: 180 }}
              InputLabelProps={{ shrink: true }}
            />
          </Stack>
        </Card>

        {/* Table */}
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Invoice</TableCell>
                  <TableCell>Client</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Due Date</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} hover>
                    <TableCell>
                      <Typography
                        variant="subtitle2"
                        sx={{
                          color: 'primary.main',
                          cursor: 'pointer',
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        {invoice.id}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: 'primary.main',
                            fontSize: '0.875rem',
                          }}
                        >
                          {getInitials(invoice.client)}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2">{invoice.client}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {invoice.email}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2">{formatDate(invoice.date)}</Typography>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2">{formatDate(invoice.dueDate)}</Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Typography variant="subtitle2">{formatAmount(invoice.amount)}</Typography>
                    </TableCell>

                    <TableCell>
                      <Label color={getStatusColor(invoice.status)}>{invoice.status}</Label>
                    </TableCell>

                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <IconButton size="small" title="View">
                          <Iconify icon="solar:eye-bold" width={18} />
                        </IconButton>
                        <IconButton size="small" title="Edit">
                          <Iconify icon="solar:pen-bold" width={18} />
                        </IconButton>
                        <IconButton size="small" title="Download">
                          📥
                        </IconButton>
                        <IconButton size="small" color="error" title="Delete">
                          <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination */}
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {filteredInvoices.length} of {invoices.length} invoices
            </Typography>
            <Pagination count={3} color="primary" />
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}
