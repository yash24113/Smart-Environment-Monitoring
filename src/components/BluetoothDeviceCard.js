import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  LinearProgress,
  Grid,
  Alert,
  Divider,
  Tooltip,
  Badge,
  Avatar,
  ListItemIcon,
  ListItemText,
  Collapse,
  CardActionArea,
  CardActions,
  Button
} from '@mui/material';
import {
  Bluetooth,
  BatteryFull,
  Battery20,
  Battery50,
  Battery80,
  Battery90,
  BatteryAlert,
  SignalCellularAlt,
  SignalCellular0Bar,
  SignalCellular1Bar,
  SignalCellular2Bar,
  SignalCellular3Bar,
  SignalCellular4Bar,
  Memory,
  MoreVert,
  Settings,
  Delete,
  Link as LinkIcon,
  LinkOff,
  Laptop,
  Phone,
  PhoneAndroid,
  PhoneIphone,
  Tablet,
  Watch,
  Headset,
  Speaker,
  Computer,
  Devices,
  Info,
  Refresh,
  Edit,
  ExpandMore,
  ExpandLess,
  CheckCircle,
  Error as ErrorIcon,
  Warning,
  SignalWifiStatusbarConnectedNoInternet4
} from '@mui/icons-material';

const BluetoothDeviceCard = ({ device, onUpdate, onDelete, onConnect, onDisconnect }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [lastSeen, setLastSeen] = useState('');
  const [status, setStatus] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  // Update last seen time and status when device data changes
  useEffect(() => {
    if (device?.lastSeen) {
      const lastSeenDate = new Date(device.lastSeen);
      setLastSeen(formatDistanceToNow(lastSeenDate, { addSuffix: true }));
      
      // Determine device status
      const minutesAgo = (Date.now() - lastSeenDate) / (1000 * 60);
      if (device.isConnected) {
        if (minutesAgo < 2) {
          setStatus({ text: 'Online', color: 'success', icon: <CheckCircle color="success" fontSize="small" /> });
        } else if (minutesAgo < 10) {
          setStatus({ text: 'Idle', color: 'warning', icon: <Warning color="warning" fontSize="small" /> });
        } else {
          setStatus({ text: 'Stale', color: 'error', icon: <ErrorIcon color="error" fontSize="small" /> });
        }
      } else {
        setStatus({ text: 'Offline', color: 'default', icon: <ErrorIcon color="disabled" fontSize="small" /> });
      }
    }
  }, [device]);

  const handleMenuOpen = (event) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      // Simulate refresh delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      // Call parent to refresh device data
      if (onUpdate) onUpdate(device.deviceId, { lastRefreshed: new Date().toISOString() });
    } finally {
      setRefreshing(false);
    }
  };

  const getDeviceIcon = (deviceType) => {
    const iconProps = { sx: { fontSize: 32 } };
    
    if (!deviceType) return <Devices {...iconProps} />;
    
    const type = deviceType.toLowerCase();
    
    if (type.includes('phone') || type.includes('mobile')) {
      return device.manufacturer?.toLowerCase().includes('apple') ? 
        <PhoneIphone {...iconProps} /> : <PhoneAndroid {...iconProps} />;
    } else if (type.includes('tablet') || type.includes('ipad')) {
      return <Tablet {...iconProps} />;
    } else if (type.includes('laptop') || type.includes('notebook') || type.includes('macbook')) {
      return <Laptop {...iconProps} />;
    } else if (type.includes('watch') || type.includes('wearable')) {
      return <Watch {...iconProps} />;
    } else if (type.includes('headset') || type.includes('earbud') || type.includes('airpods')) {
      return <Headset {...iconProps} />;
    } else if (type.includes('speaker') || type.includes('sound')) {
      return <Speaker {...iconProps} />;
    } else if (type.includes('computer') || type.includes('desktop') || type.includes('pc')) {
      return <Computer {...iconProps} />;
    }
    
    return <Devices {...iconProps} />;
  };

  const getBatteryIcon = (level) => {
    if (level === undefined || level === null) return null;
    
    const iconProps = { fontSize: 'small', sx: { mr: 0.5 } };
    
    if (level > 90) return <BatteryFull color="success" {...iconProps} />;
    if (level > 70) return <Battery90 color="success" {...iconProps} />;
    if (level > 50) return <Battery80 color="success" {...iconProps} />;
    if (level > 30) return <Battery50 color="warning" {...iconProps} />;
    if (level > 10) return <Battery20 color="error" {...iconProps} />;
    return <BatteryAlert color="error" {...iconProps} />;
  };

  const getSignalIcon = (strength) => {
    if (strength === undefined || strength === null) return null;
    
    const iconProps = { fontSize: 'small', sx: { mr: 0.5 } };
    
    if (strength > 75) return <SignalCellular4Bar color="success" {...iconProps} />;
    if (strength > 50) return <SignalCellular3Bar color="success" {...iconProps} />;
    if (strength > 25) return <SignalCellular2Bar color="warning" {...iconProps} />;
    if (strength > 0) return <SignalCellular1Bar color="error" {...iconProps} />;
    return <SignalCellular0Bar color="disabled" {...iconProps} />;
  };

  const getConnectionStatusColor = (isConnected) => {
    return isConnected ? 'success' : 'error';
  };

  const getBatteryColor = (batteryPercent) => {
    if (batteryPercent < 20) return 'error';
    if (batteryPercent < 50) return 'warning';
    return 'success';
  };

  const renderDetailItem = (label, value, icon, color) => (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
      {icon && React.cloneElement(icon, { 
        fontSize: 'small', 
        sx: { 
          mr: 1, 
          color: color || 'text.secondary',
          width: 20,
          textAlign: 'center'
        } 
      })}
      <Typography variant="body2" color="text.secondary" noWrap>
        <Box component="span" sx={{ fontWeight: 'medium', color: 'text.primary' }}>
          {label}: 
        </Box>
        {value || 'N/A'}
      </Typography>
    </Box>
  );

  return (
    <Card 
      variant="outlined"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          boxShadow: 3,
          transform: 'translateY(-2px)'
        },
        borderLeft: `4px solid ${status.color === 'success' ? '#4caf50' : status.color === 'warning' ? '#ff9800' : '#9e9e9e'}`
      }}
    >
      <CardActionArea onClick={() => setExpanded(!expanded)}>
        <CardContent sx={{ pb: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start">
            <Box display="flex" alignItems="center" flexGrow={1} minWidth={0}>
              <Box sx={{ mr: 2, display: 'flex' }}>
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  badgeContent={status.icon}
                >
                  <Avatar 
                    sx={{ 
                      bgcolor: 'primary.light',
                      color: 'primary.contrastText',
                      width: 48,
                      height: 48
                    }}
                  >
                    {getDeviceIcon(device.deviceType)}
                  </Avatar>
                </Badge>
              </Box>
              <Box minWidth={0}>
                <Typography 
                  variant="subtitle1" 
                  component="div" 
                  noWrap
                  sx={{ fontWeight: 'medium' }}
                >
                  {device.deviceName || 'Unknown Device'}
                </Typography>
                <Box display="flex" alignItems="center" flexWrap="wrap">
                  <Chip
                    icon={device.isConnected ? <LinkIcon color="primary" /> : <LinkOff color="disabled" />}
                    label={device.isConnected ? 'Connected' : 'Disconnected'}
                    size="small"
                    color={device.isConnected ? 'primary' : 'default'}
                    variant="outlined"
                    sx={{ mr: 0.5, mb: 0.5, height: 24 }}
                  />
                  {device.deviceType && (
                    <Chip
                      label={device.deviceType.charAt(0).toUpperCase() + device.deviceType.slice(1)}
                      size="small"
                      variant="outlined"
                      sx={{ mr: 0.5, mb: 0.5, height: 24 }}
                    />
                  )}
                </Box>
              </Box>
            </Box>
            <Box display="flex" alignItems="center">
              {device.batteryPercent !== undefined && device.batteryPercent !== null && (
                <Tooltip title={`Battery: ${device.batteryPercent}%`}>
                  <Chip
                    icon={getBatteryIcon(device.batteryPercent)}
                    label={`${device.batteryPercent}%`}
                    size="small"
                    sx={{ 
                      mr: 1,
                      height: 24,
                      bgcolor: device.batteryPercent < 20 ? 'error.light' : 'transparent'
                    }}
                  />
                </Tooltip>
              )}
              
              {device.signalStrength !== undefined && device.signalStrength !== null && (
                <Tooltip title={`Signal: ${device.signalStrength}%`}>
                  <Chip
                    icon={getSignalIcon(device.signalStrength)}
                    label={`${device.signalStrength}%`}
                    size="small"
                    sx={{ 
                      mr: 1,
                      height: 24,
                      display: { xs: 'none', sm: 'flex' }
                    }}
                  />
                </Tooltip>
              )}
              
              <IconButton 
                size="small" 
                onClick={(e) => {
                  e.stopPropagation();
                  handleMenuOpen(e);
                }}
              >
                <MoreVert fontSize="small" />
              </IconButton>
              
              <IconButton 
                size="small" 
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(!expanded);
                }}
              >
                {expanded ? <ExpandLess /> : <ExpandMore />}
              </IconButton>
            </Box>
          </Box>
          
          <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary">
              {device.macAddress || 'No MAC address'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {lastSeen}
            </Typography>
          </Box>
        </CardContent>
      </CardActionArea>
      
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Divider />
        <CardContent sx={{ pt: 1, pb: '8px !important' }}>
          <Grid container spacing={1}>
            <Grid item xs={12} sm={6}>
              {renderDetailItem('Manufacturer', device.manufacturer, <Memory />)}
              {renderDetailItem('Model', device.model, <Info />)}
              {renderDetailItem('OS', device.os, <Computer />)}
            </Grid>
            <Grid item xs={12} sm={6}>
              {renderDetailItem('OS Version', device.osVersion, <Settings />)}
              {renderDetailItem('Signal', device.signalStrength ? `${device.signalStrength}%` : null, 
                getSignalIcon(device.signalStrength))}
              {renderDetailItem('Battery', device.batteryPercent ? `${device.batteryPercent}%` : null, 
                getBatteryIcon(device.batteryPercent))}
            </Grid>
          </Grid>
        </CardContent>
        
        <CardActions sx={{ justifyContent: 'space-between', pt: 0, px: 2, pb: 1 }}>
          <Box>
            <Tooltip title="Refresh Device Info">
              <IconButton 
                size="small" 
                onClick={(e) => {
                  e.stopPropagation();
                  handleRefresh();
                }}
                disabled={refreshing}
              >
                <Refresh fontSize="small" />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Edit Device">
              <IconButton 
                size="small" 
                onClick={(e) => {
                  e.stopPropagation();
                  if (onUpdate) onUpdate(device.deviceId, {});
                }}
              >
                <Edit fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          
          <Box>
            {device.isConnected ? (
              <Button 
                size="small" 
                color="error" 
                variant="outlined"
                startIcon={<LinkOff />}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onDisconnect) onDisconnect(device.deviceId);
                }}
              >
                Disconnect
              </Button>
            ) : (
              <Button 
                size="small" 
                color="primary" 
                variant="contained"
                startIcon={<LinkIcon />}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onConnect) onConnect(device.deviceId);
                }}
              >
                Connect
              </Button>
            )}
          </Box>
        </CardActions>
      </Collapse>
      
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        onClick={(e) => e.stopPropagation()}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            if (onUpdate) onUpdate(device.deviceId, {});
          }}
        >
          <ListItemIcon>
            <Edit fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit Device</ListItemText>
        </MenuItem>
        
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            setExpanded(!expanded);
          }}
        >
          <ListItemIcon>
            {expanded ? <ExpandLess /> : <ExpandMore />}
          </ListItemIcon>
          <ListItemText>{expanded ? 'Collapse' : 'Expand'} Details</ListItemText>
        </MenuItem>
        
        <Divider />
        
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            handleRefresh();
          }}
          disabled={refreshing}
        >
          <ListItemIcon>
            <Refresh fontSize="small" />
          </ListItemIcon>
          <ListItemText>Refresh Device</ListItemText>
        </MenuItem>
        
        <Divider />
        
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            if (device.isConnected && onDisconnect) {
              onDisconnect(device.deviceId);
            } else if (!device.isConnected && onConnect) {
              onConnect(device.deviceId);
            }
          }}
        >
          <ListItemIcon>
            {device.isConnected ? <LinkOff color="error" /> : <LinkIcon color="primary" />}
          </ListItemIcon>
          <ListItemText>
            {device.isConnected ? 'Disconnect' : 'Connect'}
          </ListItemText>
        </MenuItem>
        
        <Divider />
        
        <MenuItem 
          onClick={() => {
            if (window.confirm(`Are you sure you want to remove ${device.deviceName || 'this device'}?`)) {
              handleMenuClose();
              if (onDelete) onDelete(device.deviceId);
            }
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'error.main' }}>
            <Delete fontSize="small" />
          </ListItemIcon>
          <ListItemText>Remove Device</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default BluetoothDeviceCard;
