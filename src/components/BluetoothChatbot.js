import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Chip,
  Collapse,
  Button
} from '@mui/material';
import {
  Send,
  ExpandMore,
  ExpandLess,
  Bluetooth,
  Warning,
  Info
} from '@mui/icons-material';

const BluetoothChatbot = ({ alerts = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Add system alerts to messages
    if (alerts.length > 0) {
      const newMessages = alerts.map(alert => ({
        id: Date.now() + Math.random(),
        text: alert.message,
        type: 'system',
        severity: alert.severity,
        timestamp: new Date()
      }));
      setMessages(prev => [...prev, ...newMessages]);
    }
  }, [alerts]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      type: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate bot response
    setTimeout(() => {
      const botResponse = generateBotResponse(inputMessage);
      const botMessage = {
        id: Date.now() + 1,
        text: botResponse,
        type: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 1000);
  };

  const generateBotResponse = (message) => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('alert') || lowerMessage.includes('send alert')) {
      return 'I can help you with alerts! Here are the current alert conditions:\n\n' +
             '• Battery below 20%: Low battery warning\n' +
             '• Volume above 90%: High volume alert\n' +
             '• Memory usage above 80%: High memory usage\n' +
             '• CPU uptime above 1 hour: Long uptime alert\n' +
             '• Brightness above 50%: High brightness alert\n\n' +
             'Alerts are automatically sent via email when conditions are met.';
    }
    
    if (lowerMessage.includes('device') || lowerMessage.includes('bluetooth')) {
      return 'I can see your Bluetooth devices! Currently monitoring:\n\n' +
             '• Device connection status\n' +
             '• Battery levels\n' +
             '• System metrics\n' +
             '• Network status\n\n' +
             'All data is collected in real-time via Bluetooth connection.';
    }
    
    if (lowerMessage.includes('help') || lowerMessage.includes('what can you do')) {
      return 'I\'m your Bluetooth monitoring assistant! I can:\n\n' +
             '• Show device status and metrics\n' +
             '• Explain alert conditions\n' +
             '• Help with device management\n' +
             '• Provide system information\n\n' +
             'Just ask me anything about your Bluetooth devices!';
    }
    
    return 'I\'m here to help with your Bluetooth device monitoring. You can ask me about:\n\n' +
           '• Device alerts and conditions\n' +
           '• Current device status\n' +
           '• How the system works\n' +
           '• Getting help\n\n' +
           'What would you like to know?';
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      default:
        return 'default';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'error':
        return <Warning color="error" />;
      case 'warning':
        return <Warning color="warning" />;
      case 'info':
        return <Info color="info" />;
      default:
        return <Info />;
    }
  };

  return (
    <Box position="fixed" bottom={20} right={20} zIndex={1000}>
      {/* Chat Toggle Button */}
      <Button
        variant="contained"
        color="primary"
        startIcon={<Bluetooth />}
        onClick={() => setIsOpen(!isOpen)}
        sx={{ mb: 1 }}
      >
        Bluetooth Assistant
        {alerts.length > 0 && (
          <Chip 
            label={alerts.length} 
            color="error" 
            size="small" 
            sx={{ ml: 1 }}
          />
        )}
      </Button>

      {/* Chat Window */}
      <Collapse in={isOpen}>
        <Paper sx={{ width: 350, height: 500, display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', bgcolor: 'primary.main', color: 'white' }}>
            <Typography variant="h6">
              Bluetooth Monitoring Assistant
            </Typography>
            <Typography variant="caption">
              Ask me about your devices and alerts
            </Typography>
          </Box>

          {/* Messages */}
          <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
            <List>
              {messages.map((message) => (
                <ListItem key={message.id} sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Chip
                      label={message.type === 'user' ? 'You' : 'Assistant'}
                      color={message.type === 'user' ? 'primary' : 'secondary'}
                      size="small"
                    />
                    {message.severity && (
                      <Chip
                        icon={getSeverityIcon(message.severity)}
                        label={message.severity}
                        color={getSeverityColor(message.severity)}
                        size="small"
                      />
                    )}
                  </Box>
                  <ListItemText
                    primary={message.text}
                    secondary={message.timestamp.toLocaleTimeString()}
                    sx={{ 
                      '& .MuiListItemText-primary': { 
                        whiteSpace: 'pre-line',
                        fontFamily: 'monospace'
                      }
                    }}
                  />
                </ListItem>
              ))}
              {isTyping && (
                <ListItem>
                  <ListItemText
                    primary="Assistant is typing..."
                    secondary="Just a moment..."
                  />
                </ListItem>
              )}
            </List>
            <div ref={messagesEndRef} />
          </Box>

          {/* Input */}
          <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Box display="flex" gap={1}>
              <TextField
                fullWidth
                size="small"
                placeholder="Ask about your Bluetooth devices..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <IconButton 
                color="primary" 
                onClick={handleSendMessage}
                disabled={!inputMessage.trim()}
              >
                <Send />
              </IconButton>
            </Box>
          </Box>
        </Paper>
      </Collapse>
    </Box>
  );
};

export default BluetoothChatbot;
