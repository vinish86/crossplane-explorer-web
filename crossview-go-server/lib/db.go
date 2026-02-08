package lib

// Database is a placeholder struct for compatibility
// No actual database is used in desktop mode
type Database struct {
}

// NewDatabase creates a no-op database for desktop mode
func NewDatabase(env Env, logger Logger) Database {
	logger.Info("Running in desktop mode - no database required")
	return Database{}
}

// Close is a no-op for desktop mode
func (d Database) Close() error {
	return nil
}
