import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip,
  Tabs,
  Tab
} from '@mui/material';
import {
  Bluetooth,
  Refresh,
  Add,
  BluetoothSearching
} from '@mui/icons-material';
import BluetoothDeviceCard from './BluetoothDeviceCard';
import BluetoothDeviceDiscovery from './BluetoothDeviceDiscovery';
import { bluetoothAPI } from '../services/api';

const BluetoothDashboard = ({ socket }) => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [showDisconnected, setShowDisconnected] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    fetchDevices();
    
    if (socket) {
      socket.emit('join-bluetooth');
      
      socket.on('bluetoothDeviceUpdate', handleDeviceUpdate);
      socket.on('bluetoothDeviceRemoved', handleDeviceRemoved);
      socket.on('bluetoothAlerts', handleAlerts);
      
      return () => {
        socket.off('bluetoothDeviceUpdate');
        socket.off('bluetoothDeviceRemoved');
        socket.off('bluetoothAlerts');
      };
    }
  }, [socket]);

  // Auto-clear notifications after 5 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      setError(null);
      // Get all devices, not just connected ones
      const response = await bluetoothAPI.getDevices();
      // Ensure we always set an array
      const deviceArray = Array.isArray(response.data) ? response.data : [];
      setDevices(deviceArray);
    } catch (error) {
      console.error('Error fetching Bluetooth devices:', error);
      setError('Failed to fetch Bluetooth devices');
      // Ensure devices is always an array even on error
      setDevices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeviceUpdate = (updatedDevice) => {
    console.log('handleDeviceUpdate called with:', updatedDevice);
    setDevices(prev => {
      console.log('Previous devices state:', prev);
      // Ensure prev is always an array
      const currentDevices = Array.isArray(prev) ? prev : [];
      console.log('Current devices array:', currentDevices);
      
      if (!updatedDevice || !updatedDevice.deviceId) {
        console.warn('Invalid device update received:', updatedDevice);
        return currentDevices;
      }
      
      const index = currentDevices.findIndex(d => d.deviceId === updatedDevice.deviceId);
      if (index >= 0) {
        const newDevices = [...currentDevices];
        newDevices[index] = updatedDevice;
        return newDevices;
      } else {
        return [...currentDevices, updatedDevice];
      }
    });
  };

  const handleDeviceRemoved = ({ deviceId }) => {
    console.log('handleDeviceRemoved called with deviceId:', deviceId);
    setDevices(prev => {
      console.log('Previous devices state for removal:', prev);
      // Ensure prev is always an array
      const currentDevices = Array.isArray(prev) ? prev : [];
      if (!deviceId) {
        console.warn('Invalid deviceId for removal:', deviceId);
        return currentDevices;
      }
      return currentDevices.filter(d => d.deviceId !== deviceId);
    });
  };

  const handleAlerts = (alertData) => {
    console.log('Bluetooth alerts received:', alertData);
    // You can show notifications here
  };

  const handleForceDiscovery = async () => {
    try {
      setScanning(true);
      setNotification({ type: 'info', message: '🚀 Force discovering nearby Bluetooth devices...' });
      console.log('🚀 Force discovering nearby Bluetooth devices...');
      
      // Force discovery of new devices
      const response = await bluetoothAPI.forceDiscovery();
      
      if (response.data.success) {
        const discoveredCount = response.data.data.discoveredCount;
        if (discoveredCount > 0) {
          setNotification({ 
            type: 'success', 
            message: `🎉 Discovered ${discoveredCount} new Bluetooth device(s)!` 
          });
        } else {
          setNotification({ 
            type: 'warning', 
            message: '⚠️ No new devices discovered. Try turning on Bluetooth on nearby devices.' 
          });
        }
      }
      
      // Wait a bit for devices to be discovered and processed
      setTimeout(() => {
        fetchDevices();
        setScanning(false);
        console.log('✅ Force discovery completed');
      }, 3000);
    } catch (error) {
      console.error('Error in force discovery:', error);
      setNotification({ 
        type: 'error', 
        message: '❌ Error during force discovery. Please try again.' 
      });
      setScanning(false);
    }
  };

  const handleDeviceDiscovered = (newDevice) => {
    console.log('New device discovered:', newDevice);
    // Add the new device to the list
    setDevices(prev => {
      const currentDevices = Array.isArray(prev) ? prev : [];
      return [...currentDevices, newDevice];
    });
    
    // Show notification
    setNotification({ 
      type: 'success', 
      message: `📱 New device discovered: ${newDevice.deviceName}` 
    });
    
    // Switch to the devices tab
    setActiveTab(0);
  };

  const handleScanDevices = async () => {
    try {
      setScanning(true);
      await bluetoothAPI.scanDevices();
      // Wait a bit for devices to be discovered
      setTimeout(() => {
        fetchDevices();
        setScanning(false);
      }, 5000);
    } catch (error) {
      console.error('Error scanning devices:', error);
      setScanning(false);
    }
  };

  const handleConnectDevice = async (deviceId) => {
    try {
      await bluetoothAPI.connectDevice(deviceId);
      fetchDevices();
    } catch (error) {
      console.error('Error connecting device:', error);
    }
  };

  const handleDisconnectDevice = async (deviceId) => {
    try {
      await bluetoothAPI.disconnectDevice(deviceId);
      fetchDevices();
    } catch (error) {
      console.error('Error disconnecting device:', error);
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    try {
      await bluetoothAPI.removeDevice(deviceId);
      fetchDevices();
    } catch (error) {
      console.error('Error removing device:', error);
    }
  };

  const handleUpdateDevice = async (deviceId, updates) => {
    try {
      await bluetoothAPI.updateDevice(deviceId, updates);
      fetchDevices();
    } catch (error) {
      console.error('Error updating device:', error);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Filter devices based on connection status and user preference
  const getFilteredDevices = () => {
    if (showDisconnected) {
      return devices; // Show all devices
    } else {
      return devices.filter(device => device.isConnected); // Show only connected devices
    }
  };

  const filteredDevices = getFilteredDevices();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box display="flex" alignItems="center" gap={1}>
          <Bluetooth color="primary" />
          <Typography variant="h5" component="h2">
            Bluetooth Devices
          </Typography>
          <Chip 
            label={`${filteredDevices.length} ${showDisconnected ? 'total' : 'connected'}`} 
            color="primary" 
            variant="outlined" 
            size="small" 
          />
        </Box>
        
        <Box display="flex" gap={1}>
          <Button
            variant="outlined"
            onClick={() => setShowDisconnected(!showDisconnected)}
            size="small"
          >
            {showDisconnected ? 'Hide Disconnected' : 'Show All Devices'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<BluetoothSearching />}
            onClick={handleScanDevices}
            disabled={scanning}
          >
            {scanning ? 'Scanning...' : 'Scan Devices'}
          </Button>
          <Button
            variant="contained"
            startIcon={<BluetoothSearching />}
            onClick={handleForceDiscovery}
            disabled={scanning}
          >
            {scanning ? 'Force Discovering...' : 'Force Discover Devices'}
          </Button>
          <Button
            variant="contained"
            startIcon={<Refresh />}
            onClick={fetchDevices}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Notification Display */}
      {notification && (
        <Alert
          severity={notification.type}
          sx={{ mb: 3 }}
          onClose={() => setNotification(null)}
        >
          {notification.message}
        </Alert>
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Connected Devices" />
          <Tab label="Discover New Devices" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Box>
          {/* No Devices */}
          {(!Array.isArray(filteredDevices) || filteredDevices.length === 0) && !loading && (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Bluetooth sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {showDisconnected ? 'No Bluetooth devices found' : 'No Bluetooth devices connected'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {showDisconnected 
                  ? 'Use the "Discover New Devices" tab to find and connect to Bluetooth devices'
                  : 'Use the "Discover New Devices" tab to find and connect to Bluetooth devices, or show all devices to see disconnected ones'
                }
              </Typography>
              <Box display="flex" gap={2} justifyContent="center">
                <Button
                  variant="contained"
                  startIcon={<BluetoothSearching />}
                  onClick={() => setActiveTab(1)}
                >
                  Discover Devices
                </Button>
                {!showDisconnected && (
                  <Button
                    variant="outlined"
                    onClick={() => setShowDisconnected(true)}
                  >
                    Show All Devices
                  </Button>
                )}
              </Box>
            </Paper>
          )}

          {/* Devices Grid */}
          {Array.isArray(filteredDevices) && filteredDevices.length > 0 && (
            <Grid container spacing={3}>
              {filteredDevices.map((device) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={device.deviceId}>
                  <BluetoothDeviceCard
                    device={device}
                    onUpdate={handleUpdateDevice}
                    onDelete={handleDisconnectDevice}
                    onConnect={handleConnectDevice}
                    onDisconnect={handleDisconnectDevice}
                  />
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {activeTab === 1 && (
        <BluetoothDeviceDiscovery onDeviceDiscovered={handleDeviceDiscovered} />
      )}
    </Box>
  );
};

export default BluetoothDashboard;
