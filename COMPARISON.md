# Server Edition vs Desktop Edition - Feature Comparison

> **Note**: This desktop edition is inspired by [crossview](https://github.com/corpobit/crossview), adapted for single-user desktop use.

## Quick Comparison Table

| Feature | Server Edition | Desktop Edition |
|---------|----------------|-----------------|
| **Deployment** | Docker/Kubernetes | ✅ Single Binary |
| **Database** | PostgreSQL Required | ❌ Not Needed |
| **Authentication** | Login/Register + SSO | ❌ No Auth |
| **Multi-User** | ✅ Yes | ❌ Single User |
| **User Management** | ✅ Admin Panel | ❌ N/A |
| **Session Management** | ✅ Cookie-based | ❌ N/A |
| **SSO Support** | ✅ OIDC/SAML | ❌ N/A |
| **Kubeconfig** | Manual Upload | ✅ Auto-detected |
| **Context Switching** | ✅ Via UI | ✅ Via UI |
| **Port** | Configurable (default 3000) | Configurable (default 3001) |
| **CORS** | Restricted | ✅ Permissive (*) |
| **Resource Viewing** | ✅ Yes | ✅ Yes |
| **WebSocket Updates** | ✅ Yes | ✅ Yes |
| **Resource Search** | ✅ Yes | ✅ Yes |
| **Dashboard** | ✅ Yes | ✅ Yes |
| **Binary Size** | N/A (Docker) | ~50 MB |
| **Setup Time** | 15-30 minutes | < 1 minute |
| **Prerequisites** | Docker, PostgreSQL, K8s | Just kubectl config |

## Detailed Comparison

### Installation & Setup

#### Server Edition
```bash
# Prerequisites
- Docker or Kubernetes cluster
- PostgreSQL database
- Helm (for K8s deployment)
- Config files setup

# Installation
helm install crossview ./helm/crossview
# or
docker-compose up

# Setup
- Configure database connection
- Set up environment variables
- Create admin user
- Configure SSO (optional)

# Time: 15-30 minutes
```

#### Desktop Edition
```bash
# Prerequisites
- kubectl configured

# Installation
./build.sh

# Setup
./crossplane-explorer-web app:serve

# Time: < 1 minute
```

### Architecture

#### Server Edition
```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
┌──────▼──────────┐
│  Load Balancer  │
└──────┬──────────┘
       │
┌──────▼──────────┐       ┌──────────────┐
│  Go Backend     │◄──────┤  PostgreSQL  │
│  (Container)    │       └──────────────┘
└──────┬──────────┘
       │
┌──────▼──────────┐
│   Kubernetes    │
│     Cluster     │
└─────────────────┘
```

#### Desktop Edition
```
┌─────────────┐
│   Browser   │
│ (localhost) │
└──────┬──────┘
       │
┌──────▼──────────┐
│  Go Binary      │
│  (Single File)  │
└──────┬──────────┘
       │
┌──────▼──────────┐
│   Kubernetes    │
│     Cluster     │
└─────────────────┘
```

### Use Cases

#### Server Edition Best For
- ✅ Team/Organization use
- ✅ Production monitoring
- ✅ Multiple users
- ✅ Access control requirements
- ✅ Audit logging needed
- ✅ Centralized deployment
- ✅ Always-on availability

#### Desktop Edition Best For
- ✅ Personal development
- ✅ Local testing
- ✅ Quick troubleshooting
- ✅ Learning Crossplane
- ✅ Offline/air-gapped environments
- ✅ No infrastructure setup
- ✅ Portable binary

### Security

#### Server Edition
- User authentication required
- Role-based access control
- Session management
- SSO integration
- Database encryption
- API authentication tokens
- Audit logs

#### Desktop Edition
- No authentication (local only)
- Direct kubeconfig access
- Single-user assumption
- Uses local kubectl permissions
- No session management
- No audit logs
- Security = kubectl security

### Performance

#### Server Edition
- Database queries for users/sessions
- Session validation on each request
- Database connection pool
- Multiple concurrent users
- Caching layer needed

#### Desktop Edition
- No database overhead
- No session validation
- Direct Kubernetes API calls
- Single user (no contention)
- Minimal memory footprint

### Configuration

#### Server Edition
```yaml
# config.yaml required
server:
  port: 3000
  session:
    secret: "..."
database:
  host: postgres
  port: 5432
  username: crossview
  password: "..."
  database: crossview
sso:
  enabled: true
  oidc:
    issuer: "..."
    client_id: "..."
```

#### Desktop Edition
```bash
# Environment variables only
PORT=3001                    # Optional
KUBECONFIG=~/.kube/config   # Auto-detected
LOG_LEVEL=info              # Optional
```

### Maintenance

#### Server Edition
- Database backups needed
- Database migrations
- User management
- Session cleanup
- Log rotation
- Container updates
- SSL certificate renewal

#### Desktop Edition
- No maintenance needed
- No backups required
- No migrations
- Just update binary
- Self-contained

### Cost

#### Server Edition
- Infrastructure costs:
  - Kubernetes cluster
  - PostgreSQL database
  - Load balancer
  - Storage
  - Compute resources
- Time costs:
  - Setup and configuration
  - Ongoing maintenance
  - User management
  - Troubleshooting

#### Desktop Edition
- Zero infrastructure costs
- Minimal time costs:
  - One-time build: ~5 minutes
  - Zero maintenance
  - Zero ongoing costs
- Only local resources used

### Limitations

#### Server Edition Limitations
- Requires infrastructure
- Complex setup
- Database dependency
- Network dependency
- Higher resource usage

#### Desktop Edition Limitations
- Single user only
- No user management
- No access control
- No audit logs
- No data persistence (beyond kubeconfig)
- Not suitable for teams
- Requires local kubeconfig

## Decision Matrix

### Choose Server Edition If:
- [ ] Multiple users need access
- [ ] Need access control/RBAC
- [ ] Centralized deployment required
- [ ] Audit logging needed
- [ ] Production monitoring
- [ ] Team collaboration
- [ ] SSO integration required

### Choose Desktop Edition If:
- [x] Personal/individual use
- [x] Local development
- [x] Quick testing/debugging
- [x] Learning Crossplane
- [x] No infrastructure available
- [x] Portable tool needed
- [x] Offline/air-gapped environment

## Migration Path

### Server → Desktop
Not recommended for production, but possible for development:
1. Export kubeconfig from server
2. Download desktop binary
3. Run locally
4. Same features, no auth

### Desktop → Server
Recommended path for growing teams:
1. Start with desktop for learning
2. Understand the tool
3. Deploy server edition when team needs it
4. No data migration needed (kubeconfig is standard)

## Summary

| Aspect | Server Edition | Desktop Edition |
|--------|----------------|-----------------|
| **Complexity** | High | Low |
| **Setup Time** | Hours | Minutes |
| **Cost** | Infrastructure | Free |
| **Maintenance** | Regular | None |
| **Users** | Multiple | Single |
| **Best For** | Teams | Individuals |
| **Security** | Built-in | Local kubectl |

Both editions provide the same Crossplane exploration features. The choice depends on your use case:
- **Teams/Production** → Server Edition
- **Personal/Development** → Desktop Edition

---

**Recommendation**: Start with Desktop Edition for learning and personal use. Upgrade to Server Edition when you need multi-user support or team collaboration.
