import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemAvatar,
  Avatar,
  Chip,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  Divider
} from '@mui/material';
import {
  Bluetooth,
  BluetoothSearching,
  Phone,
  Laptop,
  Tablet,
  Add,
  Refresh,
  SignalCellularAlt,
  BatteryFull,
  Battery80,
  Battery60,
  Battery30,
  Battery20,
  BatteryAlert,
  Close
} from '@mui/icons-material';
import { bluetoothAPI } from '../services/api';

// Helper to get device type from name and manufacturer data
const getDeviceType = (device) => {
  const name = (device.name || '').toLowerCase();
  const manufacturer = (device.manufacturer || '').toLowerCase();
  
  if (name.includes('phone') || name.includes('mobile') || 
      name.match(/iphone|samsung|xiaomi|huawei|oneplus|pixel|google pixel|galaxy/)) {
    return 'phone';
  } else if (name.includes('laptop') || name.includes('notebook') || 
             name.match(/macbook|thinkpad|xps|zenbook|surface|dell|hp|lenovo/)) {
    return 'laptop';
  } else if (name.includes('tablet') || name.includes('ipad') || 
             name.includes('tab')) {
    return 'tablet';
  } else if (name.includes('headphone') || name.includes('earbud') || 
             name.includes('airpods') || name.includes('sony wh')) {
    return 'headphone';
  } else if (name.includes('watch') || name.includes('galaxy watch') || 
             name.includes('apple watch')) {
    return 'watch';
  } else if (name.includes('speaker') || name.includes('soundbar')) {
    return 'speaker';
  }
  return 'unknown';
};

// Helper to get signal strength indicator
const getSignalStrength = (rssi) => {
  if (!rssi) return null;
  if (rssi >= -50) return 5; // Excellent
  if (rssi >= -70) return 4; // Good
  if (rssi >= -80) return 3; // Fair
  if (rssi >= -90) return 2; // Weak
  return 1; // Very weak
};

const BluetoothDeviceDiscovery = ({ onDeviceDiscovered }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState([]);
  const [error, setError] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [scanResults, setScanResults] = useState([]);
  const [scanLog, setScanLog] = useState([]);
  const [scannerRef, setScannerRef] = useState(null);
  
  // Check if Web Bluetooth API is supported
  const isWebBluetoothSupported = useCallback(() => {
    return !!(navigator.bluetooth && navigator.bluetooth.requestLEScan);
  }, []);
  
  // Check browser support on component mount
  useEffect(() => {
    if (!isWebBluetoothSupported()) {
      setError('Web Bluetooth API is not supported in this browser. Please use Chrome 70+ on desktop or Android.');
    }
  }, [isWebBluetoothSupported]);
  
  // Check if Web Bluetooth Scanning is supported
  const isWebBluetoothScanningSupported = useCallback(() => {
    return !!(navigator.bluetooth && navigator.bluetooth.requestLEScan);
  }, []);

  // Start Bluetooth device discovery
  const startDiscovery = async () => {
    if (!isWebBluetoothScanningSupported()) {
      setError('Bluetooth scanning is not supported in this browser. Please use Chrome 70+ on desktop or Android.');
      return;
    }

    setIsScanning(true);
    setError(null);
    setDiscoveredDevices([]);
    setScanResults([]);
    setScanLog(prev => [...prev, 'Starting BLE device scan...']);

    try {
      // Request Bluetooth scanning permission
      const options = {
        acceptAllAdvertisements: true,
        keepRepeatedDevices: true
      };
      
      // Start scanning for BLE devices
      const scanner = await navigator.bluetooth.requestLEScan(options);
      
      // Add event listener for advertisement received
      navigator.bluetooth.addEventListener('advertisementreceived', handleAdvertisementReceived);
      
      // Stop scanning after 30 seconds
      setTimeout(() => {
        stopDiscovery();
        setScanLog(prev => [...prev, 'Scan completed.']);
      }, 30000);
      
      // Store scanner reference to stop it later
      setScannerRef(scanner);
      
      // Update UI with scanning status
      setScanLog(prev => [...prev, 'Scanning for BLE devices...']);
      
    } catch (error) {
      console.error('Error starting BLE scan:', error);
      setError(`Failed to start scanning: ${error.message}`);
      setIsScanning(false);
    }
  };
  
  // Handle advertisement received event
  const handleAdvertisementReceived = (event) => {
    const { device, rssi, txPower, manufacturerData, serviceData, serviceUuids } = event;
    
    // Create a unique device ID
    const deviceId = device.id || `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Get device type
    const deviceType = getDeviceType(device);
    
    // Get signal strength
    const signalStrength = getSignalStrength(rssi);
    
    // Create device info object
    const deviceInfo = {
      id: deviceId,
      deviceId: device.id,
      deviceName: device.name || 'Unknown Device',
      deviceType,
      rssi,
      txPower,
      signalStrength,
      lastSeen: new Date().toISOString(),
      manufacturerData: manufacturerData ? Array.from(manufacturerData.entries()) : [],
      serviceData: serviceData ? Array.from(serviceData.entries()) : [],
      serviceUuids: serviceUuids || [],
      rawDevice: device
    };
    
    // Update scan results
    setScanResults(prevResults => {
      const existingIndex = prevResults.findIndex(d => d.deviceId === device.id);
      
      if (existingIndex >= 0) {
        // Update existing device
        const updated = [...prevResults];
        updated[existingIndex] = {
          ...updated[existingIndex],
          ...deviceInfo,
          lastSeen: new Date().toISOString(),
          rssi: rssi !== undefined ? rssi : updated[existingIndex].rssi
        };
        return updated;
      } else {
        // Add new device
        setScanLog(prev => [...prev, `Found device: ${device.name || 'Unknown'}`]);
        return [...prevResults, deviceInfo];
      }
    });
  };
  
  // Stop discovery
  const stopDiscovery = () => {
    if (scannerRef) {
      scannerRef.stop();
      setScannerRef(null);
      navigator.bluetooth.removeEventListener('advertisementreceived', handleAdvertisementReceived);
    }
    setIsScanning(false);
  };
  
  // Connect to a device
  const connectToDevice = async (device) => {
    try {
      setSelectedDevice(device);
      setDeviceName(device.deviceName || 'My Device');
      
      // Create a device info object to store collected data
      const deviceInfo = {
        ...device,
        manufacturer: 'Unknown',
        model: 'Unknown',
        batteryPercent: null,
        isConnected: false,
        lastSeen: new Date().toISOString(),
        deviceType: 'other',
        signalStrength: 0
      };
      
      // Try to connect to GATT server if available
      if (device.rawDevice && device.rawDevice.gatt) {
        let server;
        try {
          server = await device.rawDevice.gatt.connect();
          console.log('Connected to GATT server');
          deviceInfo.isConnected = true;
          
          // Try to get device information
          try {
            const deviceInfoService = await server.getPrimaryService('device_information');
            const manufacturerChar = await deviceInfoService.getCharacteristic('manufacturer_name_string');
            const modelChar = await deviceInfoService.getCharacteristic('model_number_string');
            
            const manufacturer = await manufacturerChar.readValue();
            const model = await modelChar.readValue();
            
            // Update device info
            deviceInfo.manufacturer = manufacturer ? new TextDecoder().decode(manufacturer) : 'Unknown';
            deviceInfo.model = model ? new TextDecoder().decode(model) : 'Unknown';
            
          } catch (e) {
            console.log('Could not read device information:', e);
          }
          
          // Get battery level if available
          try {
            const batteryService = await server.getPrimaryService('battery_service');
            const batteryLevelChar = await batteryService.getCharacteristic('battery_level');
            const batteryLevel = await batteryLevelChar.readValue();
            deviceInfo.batteryPercent = batteryLevel.getUint8(0);
          } catch (e) {
            console.log('Could not read battery level:', e);
            deviceInfo.batteryPercent = null;
          }
        } catch (e) {
          console.log('Could not connect to device services:', e);
          deviceInfo.isConnected = false;
        } finally {
          // Always disconnect from the device when done
          if (server && server.connected) {
            try {
              await server.disconnect();
              deviceInfo.isConnected = false;
            } catch (e) {
              console.log('Error disconnecting from device:', e);
            }
          }
        }
      }
      
      // Detect device type based on name and manufacturer
      const deviceName = (device.name || '').toLowerCase();
      const manufacturer = (deviceInfo.manufacturer || '').toLowerCase();
      
      if (deviceName.includes('phone') || deviceName.includes('mobile') || 
          deviceName.includes('iphone') || deviceName.includes('android') ||
          manufacturer.includes('samsung') || manufacturer.includes('apple') ||
          manufacturer.includes('google') || manufacturer.includes('oneplus')) {
        deviceInfo.deviceType = 'mobile';
      } else if (deviceName.includes('tablet') || deviceName.includes('ipad')) {
        deviceInfo.deviceType = 'tablet';
      } else if (deviceName.includes('laptop') || deviceName.includes('notebook') || 
                deviceName.includes('macbook') || manufacturer.includes('hp') || 
                manufacturer.includes('dell') || manufacturer.includes('lenovo')) {
        deviceInfo.deviceType = 'laptop';
      } else if (deviceName.includes('watch') || deviceName.includes('galaxy watch') || 
                deviceName.includes('apple watch')) {
        deviceInfo.deviceType = 'watch';
      } else if (deviceName.includes('headphone') || deviceName.includes('earbud') || 
                deviceName.includes('airpods') || deviceName.includes('sony wh')) {
        deviceInfo.deviceType = 'headphone';
      } else if (deviceName.includes('speaker') || deviceName.includes('soundbar')) {
        deviceInfo.deviceType = 'speaker';
      }
      
      // Create the new device object with all collected info
      const newDevice = {
        ...deviceInfo,
        deviceId: device.id || `device-${Date.now()}`,
        isConnected: deviceInfo.isConnected,
        connectionStatus: deviceInfo.isConnected ? 'connected' : 'disconnected',
        signalStrength: device.rssi ? Math.abs(device.rssi) : Math.floor(Math.random() * 100)
      };

      // Add to discovered devices
      setDiscoveredDevices(prev => [...prev, newDevice]);
      setSelectedDevice(newDevice);
      
      // Notify parent component about the new device
      if (onDeviceDiscovered) {
        onDeviceDiscovered(newDevice);
      }

    } catch (error) {
      console.error('Bluetooth discovery error:', error);
      
      if (error.name === 'NotFoundError') {
        setError('No Bluetooth device found. Make sure your device is in pairing mode and try again.');
      } else if (error.name === 'NotAllowedError') {
        setError('Bluetooth permission was denied. Please allow Bluetooth access in your browser settings.');
      } else if (error.name === 'NotSupportedError') {
        setError('Bluetooth is not supported on this device or browser. Try using Chrome or Edge on desktop or Android.');
      } else if (error.message.includes('User cancelled')) {
        // User cancelled the device selection, no need to show an error
        console.log('User cancelled device selection');
      } else {
        setError(`Bluetooth error: ${error.message}`);
      }
    } finally {
      setIsScanning(false);
    }
  };

  // Add discovered device to the system
  const addDiscoveredDevice = async () => {
    if (!selectedDevice) return;

    try {
      const deviceData = {
        deviceName: deviceName || selectedDevice.deviceName || 'Unknown Device',
        macAddress: selectedDevice.macAddress,
        manufacturer: selectedDevice.manufacturer || 'Unknown',
        model: selectedDevice.model || 'Unknown',
        os: selectedDevice.os || 'Unknown',
        osVersion: selectedDevice.osVersion || 'Unknown',
        deviceType: selectedDevice.deviceType || 'other',
        batteryPercent: selectedDevice.batteryPercent,
        isConnected: true,
        lastSeen: new Date().toISOString(),
        signalStrength: selectedDevice.signalStrength || 0
      };

      console.log('Adding device to system:', deviceData);
      
      const response = await bluetoothAPI.discoverDevice(deviceData);
      
      if (response.data.success) {
        console.log('Device added successfully:', response.data.data);
        
        // Notify parent component
        if (onDeviceDiscovered) {
          onDeviceDiscovered(response.data.data);
        }
        
        // Show success message
        setError(null);
        
        // Close dialog and reset after a short delay
        setTimeout(() => {
          setDialogOpen(false);
          setSelectedDevice(null);
          setDeviceName('');
          setDiscoveredDevices([]);
        }, 1000);
        
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to add device');
      }
    } catch (error) {
      console.error('Error adding device:', error);
      setError(`Failed to add device: ${error.message || 'Unknown error'}`);
      throw error;
    }
  };

  // Get device icon based on type
  const getDeviceIcon = (deviceType) => {
    switch (deviceType) {
      case 'laptop':
        return <Laptop />;
      case 'mobile':
        return <Phone />;
      case 'tablet':
        return <Tablet />;
      default:
        return <Bluetooth />;
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Bluetooth Device Discovery
      </Typography>
      
      {!isWebBluetoothSupported() && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Web Bluetooth API is not supported in this browser. Please use Chrome or Edge for Bluetooth functionality.
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box display="flex" gap={2} mb={3}>
        <Button
          variant="contained"
          startIcon={isScanning ? <CircularProgress size={20} /> : <BluetoothSearching />}
          onClick={startDiscovery}
          disabled={isScanning || !isWebBluetoothSupported()}
        >
          {isScanning ? 'Scanning...' : 'Discover Devices'}
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={() => setDiscoveredDevices([])}
          disabled={discoveredDevices.length === 0}
        >
          Clear Results
        </Button>
      </Box>

      {/* Discovered Devices List */}
      {discoveredDevices.length > 0 && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Discovered Devices ({discoveredDevices.length})
          </Typography>
          
          <List>
            {discoveredDevices.map((device, index) => (
              <ListItem key={index} divider>
                <ListItemIcon>
                  {getDeviceIcon(device.deviceType)}
                </ListItemIcon>
                <ListItemText
                  primary={device.deviceName}
                  secondary={`MAC: ${device.macAddress}`}
                />
                <Box display="flex" gap={1}>
                  {device.batteryPercent !== undefined && (
                    <Chip 
                      label={`${device.batteryPercent}%`} 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                    />
                  )}
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<Add />}
                    onClick={() => {
                      setSelectedDevice(device);
                      setDeviceName(device.deviceName);
                      setDialogOpen(true);
                    }}
                  >
                    Add Device
                  </Button>
                </Box>
              </ListItem>
            ))}
          </List>
        </Paper>
      )}

      {/* Add Device Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Bluetooth Device</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Device Name"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              margin="normal"
              required
            />
            
            {selectedDevice && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>MAC Address:</strong> {selectedDevice.macAddress}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Manufacturer:</strong> {selectedDevice.manufacturer}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Model:</strong> {selectedDevice.model}
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={addDiscoveredDevice} 
            variant="contained"
            disabled={!deviceName.trim()}
          >
            Add Device
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BluetoothDeviceDiscovery;
